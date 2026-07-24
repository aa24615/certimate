package auth

import (
	"context"
	"database/sql"
	"errors"
	"net/mail"
	"strings"

	"github.com/pocketbase/dbx"
	"github.com/pocketbase/pocketbase/core"

	"github.com/certimate-go/certimate/internal/app"
	"github.com/certimate-go/certimate/internal/domain"
	"github.com/certimate-go/certimate/internal/domain/dtos"
)

var (
	errEmailExists          = domain.NewError(409, "email already registered")
	errEmailInvalid         = domain.NewError(400, "invalid email address")
	errPasswordTooShort     = domain.NewError(400, "password should be at least 10 characters")
	errPasswordNotMatch     = domain.NewError(400, "passwords do not match")
	errEmailEmpty           = domain.NewError(400, "email is required")
	errPasswordEmpty        = domain.NewError(400, "password is required")
	errPasswordConfirmEmpty = domain.NewError(400, "password confirmation is required")
)

type Service struct {
	app core.App
}

func NewService(appInstance core.App) *Service {
	if appInstance == nil {
		appInstance = app.GetApp()
	}
	return &Service{app: appInstance}
}

func (s *Service) Register(ctx context.Context, req *dtos.AuthRegisterReq) (*dtos.AuthRegisterResp, error) {
	if req == nil {
		return nil, domain.ErrInvalidParams
	}

	email := strings.TrimSpace(strings.ToLower(req.Email))
	if email == "" {
		return nil, errEmailEmpty
	}

	if _, err := mail.ParseAddress(email); err != nil {
		return nil, errEmailInvalid
	}

	password := req.Password
	passwordConfirm := req.PasswordConfirm

	if password == "" {
		return nil, errPasswordEmpty
	}
	if passwordConfirm == "" {
		return nil, errPasswordConfirmEmpty
	}
	if len(password) < 10 {
		return nil, errPasswordTooShort
	}
	if password != passwordConfirm {
		return nil, errPasswordNotMatch
	}

	_, err := s.app.FindFirstRecordByFilter(
		core.CollectionNameSuperusers,
		"email={:email}",
		dbx.Params{"email": email},
	)
	if err == nil {
		return nil, errEmailExists
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return nil, err
	}

	collection, err := s.app.FindCollectionByNameOrId(core.CollectionNameSuperusers)
	if err != nil {
		return nil, err
	}

	record := core.NewRecord(collection)
	record.Set("email", email)
	record.Set("password", password)
	record.Set("passwordConfirm", passwordConfirm)

	if err := s.app.Save(record); err != nil {
		return nil, err
	}

	return &dtos.AuthRegisterResp{
		Id:    record.Id,
		Email: email,
	}, nil
}
