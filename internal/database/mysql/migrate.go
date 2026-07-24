package mysql

import (
	"context"
	"fmt"
)

const schemaSQL = `
CREATE TABLE IF NOT EXISTS pb_records (
  collection VARCHAR(64) NOT NULL,
  id VARCHAR(15) NOT NULL,
  data JSON NOT NULL,
  created DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (collection, id),
  KEY idx_pb_records_collection_updated (collection, updated)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pb_meta (
  meta_key VARCHAR(128) NOT NULL,
  meta_value TEXT NOT NULL,
  updated DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (meta_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`

func Migrate(ctx context.Context) error {
	if db == nil {
		return fmt.Errorf("mysql not initialized")
	}
	_, err := db.ExecContext(ctx, schemaSQL)
	if err != nil {
		return fmt.Errorf("mysql migrate: %w", err)
	}
	return nil
}
