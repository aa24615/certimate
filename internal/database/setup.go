package database

import (
	"context"
	"fmt"
	"log/slog"
	"time"

	"github.com/pocketbase/pocketbase/core"

	"github.com/certimate-go/certimate/internal/database/mysql"
)

var currentConfig Config

func Setup(app core.App) error {
	currentConfig = LoadConfig()
	if !currentConfig.MySQLEnabled() {
		return nil
	}

	if _, err := mysql.Connect(currentConfig.MySQLDSN); err != nil {
		return fmt.Errorf("init mysql: %w", err)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	if err := mysql.Migrate(ctx); err != nil {
		return err
	}

	registerHooks(app)

	if err := importFromMySQL(app); err != nil {
		return fmt.Errorf("import from mysql: %w", err)
	}

	slog.Info("[CERTIMATE] MySQL storage enabled", slog.String("driver", currentConfig.Driver))
	return nil
}

func registerHooks(app core.App) {
	sync := func(e *core.RecordEvent) error {
		if err := mysql.UpsertRecord(e.Context, e.Record); err != nil {
			slog.Error("[CERTIMATE] mysql sync failed", slog.String("collection", e.Record.Collection().Name), slog.String("id", e.Record.Id), slog.Any("error", err))
		}
		return e.Next()
	}

	deleteSync := func(e *core.RecordEvent) error {
		if err := mysql.DeleteRecord(e.Context, e.Record); err != nil {
			slog.Error("[CERTIMATE] mysql delete sync failed", slog.String("collection", e.Record.Collection().Name), slog.String("id", e.Record.Id), slog.Any("error", err))
		}
		return e.Next()
	}

	app.OnRecordAfterCreateSuccess().BindFunc(sync)
	app.OnRecordAfterUpdateSuccess().BindFunc(sync)
	app.OnRecordAfterDeleteSuccess().BindFunc(deleteSync)
}

func importFromMySQL(app core.App) error {
	ctx := context.Background()
	collections := []string{
		"access", "settings", "acme_accounts", "certificate", "workflow",
		"workflow_run", "workflow_output", "workflow_logs", "_superusers",
	}

	for _, collectionName := range collections {
		records, err := mysql.ListRecords(ctx, collectionName)
		if err != nil {
			return err
		}
		if len(records) == 0 {
			continue
		}

		collection, err := app.FindCollectionByNameOrId(collectionName)
		if err != nil {
			return err
		}

		for _, stored := range records {
			existing, err := app.FindRecordById(collectionName, stored.ID)
			if err == nil && existing != nil {
				continue
			}

			record := core.NewRecord(collection)
			record.Id = stored.ID
			for key, value := range stored.Data {
				if key == "id" {
					continue
				}
				record.Set(key, value)
			}
			if err := app.Save(record); err != nil {
				slog.Warn("[CERTIMATE] skip mysql import record", slog.String("collection", collectionName), slog.String("id", stored.ID), slog.Any("error", err))
			}
		}
	}

	return nil
}

func MySQLEnabled() bool {
	return currentConfig.MySQLEnabled()
}
