package domain

import (
	"time"

	"github.com/google/uuid"
)

// DemoNote — запись из демо-форм MVP/MVC/MVVM для админа.
type DemoNote struct {
	ID        uuid.UUID `json:"id"`
	UserID    uuid.UUID `json:"user_id"`
	Pattern   string    `json:"pattern"`
	Title     string    `json:"title"`
	Body      string    `json:"body"`
	CreatedAt time.Time `json:"created_at"`
}

type DemoNoteRequest struct {
	Pattern string `json:"pattern"`
	Title   string `json:"title"`
	Body    string `json:"body"`
}
