package database

import (
	"os"
	"strings"
)

const (
	DriverSQLite = "sqlite"
	DriverMySQL  = "mysql"

	EnvDriver   = "CERTIMATE_DB_DRIVER"
	EnvMySQLDSN = "CERTIMATE_MYSQL_DSN"
)

type Config struct {
	Driver   string
	MySQLDSN string
}

func LoadConfig() Config {
	driver := strings.ToLower(strings.TrimSpace(os.Getenv(EnvDriver)))
	if driver == "" {
		driver = DriverSQLite
	}

	return Config{
		Driver:   driver,
		MySQLDSN: strings.TrimSpace(os.Getenv(EnvMySQLDSN)),
	}
}

func (c Config) MySQLEnabled() bool {
	return c.Driver == DriverMySQL && c.MySQLDSN != ""
}
