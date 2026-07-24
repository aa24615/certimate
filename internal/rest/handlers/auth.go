package handlers

import (
	"context"

	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/router"

	"github.com/certimate-go/certimate/internal/domain/dtos"
	"github.com/certimate-go/certimate/internal/rest/resp"
)

type authService interface {
	Register(ctx context.Context, req *dtos.AuthRegisterReq) (*dtos.AuthRegisterResp, error)
}

type AuthHandler struct {
	service authService
}

func NewAuthHandler(router *router.RouterGroup[*core.RequestEvent], service authService) {
	handler := &AuthHandler{
		service: service,
	}

	router.POST("/register", handler.register)
}

func (handler *AuthHandler) register(e *core.RequestEvent) error {
	req := &dtos.AuthRegisterReq{}
	if err := e.BindBody(req); err != nil {
		return resp.Err(e, err)
	}

	res, err := handler.service.Register(e.Request.Context(), req)
	if err != nil {
		return resp.Err(e, err)
	}

	return resp.Ok(e, res)
}
