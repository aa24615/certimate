package mysql

import (
	"context"
	"database/sql"
	"fmt"
	"sync"

	_ "github.com/go-sql-driver/mysql"
)

var (
	db   *sql.DB
	once sync.Once
	mu   sync.RWMutex
)

func Connect(dsn string) (*sql.DB, error) {
	var err error
	once.Do(func() {
		db, err = sql.Open("mysql", dsn)
		if err != nil {
			return
		}
		db.SetMaxOpenConns(25)
		db.SetMaxIdleConns(5)
		err = db.Ping()
	})
	if err != nil {
		return nil, fmt.Errorf("connect mysql: %w", err)
	}
	return db, nil
}

func DB() *sql.DB {
	mu.RLock()
	defer mu.RUnlock()
	return db
}

func Ping(ctx context.Context) error {
	if db == nil {
		return fmt.Errorf("mysql not initialized")
	}
	return db.PingContext(ctx)
}
