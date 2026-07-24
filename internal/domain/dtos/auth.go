package dtos

type AuthRegisterReq struct {
	Email           string `json:"email"`
	Password        string `json:"password"`
	PasswordConfirm string `json:"passwordConfirm"`
}

type AuthRegisterResp struct {
	Id    string `json:"id"`
	Email string `json:"email"`
}
