package mysql

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/pocketbase/pocketbase/core"
)

var syncCollections = map[string]bool{
	"access":         true,
	"settings":       true,
	"acme_accounts":  true,
	"certificate":    true,
	"workflow":       true,
	"workflow_run":   true,
	"workflow_output": true,
	"workflow_logs":  true,
	"_superusers":    true,
}

func ShouldSyncCollection(name string) bool {
	return syncCollections[name]
}

func UpsertRecord(ctx context.Context, record *core.Record) error {
	if db == nil || record == nil {
		return nil
	}
	if !ShouldSyncCollection(record.Collection().Name) {
		return nil
	}

	data := make(map[string]any, len(record.Collection().Fields)+3)
	for _, field := range record.Collection().Fields.FieldNames() {
		data[field] = record.Get(field)
	}
	data["id"] = record.Id
	data["created"] = record.GetDateTime("created").Time()
	data["updated"] = record.GetDateTime("updated").Time()

	payload, err := json.Marshal(data)
	if err != nil {
		return fmt.Errorf("marshal record: %w", err)
	}

	created := record.GetDateTime("created").Time()
	updated := record.GetDateTime("updated").Time()
	if created.IsZero() {
		created = time.Now()
	}
	if updated.IsZero() {
		updated = time.Now()
	}

	_, err = db.ExecContext(ctx, `
		INSERT INTO pb_records (collection, id, data, created, updated)
		VALUES (?, ?, ?, ?, ?)
		ON DUPLICATE KEY UPDATE data = VALUES(data), updated = VALUES(updated)
	`, record.Collection().Name, record.Id, payload, created, updated)
	if err != nil {
		return fmt.Errorf("upsert mysql record: %w", err)
	}
	return nil
}

func DeleteRecord(ctx context.Context, record *core.Record) error {
	if db == nil || record == nil {
		return nil
	}
	if !ShouldSyncCollection(record.Collection().Name) {
		return nil
	}
	_, err := db.ExecContext(ctx, `DELETE FROM pb_records WHERE collection = ? AND id = ?`, record.Collection().Name, record.Id)
	return err
}

type StoredRecord struct {
	Collection string
	ID         string
	Data       map[string]any
}

func ListRecords(ctx context.Context, collection string) ([]StoredRecord, error) {
	if db == nil {
		return nil, fmt.Errorf("mysql not initialized")
	}

	rows, err := db.QueryContext(ctx, `SELECT collection, id, data FROM pb_records WHERE collection = ? ORDER BY created ASC`, collection)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	records := make([]StoredRecord, 0)
	for rows.Next() {
		var item StoredRecord
		var raw []byte
		if err := rows.Scan(&item.Collection, &item.ID, &raw); err != nil {
			return nil, err
		}
		if err := json.Unmarshal(raw, &item.Data); err != nil {
			return nil, err
		}
		records = append(records, item)
	}
	return records, rows.Err()
}
