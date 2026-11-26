package admin

import (
	"encoding/json"
	"net/http"
	"strings"

	"messenger/internal/core/domain"
	middleware "messenger/internal/core/transport/http/middleware"
	"messenger/internal/db"

	"github.com/google/uuid"
)

type Handler struct {
	pool *db.Pool
}

func NewHandler(pool *db.Pool) *Handler {
	return &Handler{pool: pool}
}

func (h *Handler) ListNotes(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value(middleware.UserIDKey).(uuid.UUID)
	if !ok {
		http.Error(w, `{"error":"unauthorized"}`, http.StatusUnauthorized)
		return
	}

	query := `SELECT id, user_id, pattern, title, body, created_at FROM admin_demo_notes WHERE user_id = $1`
	args := []any{userID}

	if pattern := r.URL.Query().Get("pattern"); pattern != "" {
		if !validPattern(pattern) {
			http.Error(w, `{"error":"invalid pattern"}`, http.StatusBadRequest)
			return
		}
		query += ` AND pattern = $2`
		args = append(args, pattern)
	}
	query += ` ORDER BY created_at DESC`

	rows, err := h.pool.Query(r.Context(), query, args...)
	if err != nil {
		http.Error(w, `{"error":"internal server error"}`, http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	notes := []domain.DemoNote{}
	for rows.Next() {
		var note domain.DemoNote
		if err := rows.Scan(&note.ID, &note.UserID, &note.Pattern, &note.Title, &note.Body, &note.CreatedAt); err != nil {
			http.Error(w, `{"error":"internal server error"}`, http.StatusInternalServerError)
			return
		}
		notes = append(notes, note)
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(notes)
}

func (h *Handler) CreateNote(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value(middleware.UserIDKey).(uuid.UUID)
	if !ok {
		http.Error(w, `{"error":"unauthorized"}`, http.StatusUnauthorized)
		return
	}

	var req domain.DemoNoteRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, `{"error":"invalid json"}`, http.StatusBadRequest)
		return
	}

	req.Pattern = strings.ToLower(strings.TrimSpace(req.Pattern))
	req.Title = strings.TrimSpace(req.Title)
	req.Body = strings.TrimSpace(req.Body)
	if !validPattern(req.Pattern) || req.Title == "" || req.Body == "" {
		http.Error(w, `{"error":"pattern, title and body are required"}`, http.StatusBadRequest)
		return
	}

	note := &domain.DemoNote{}
	query := `
		INSERT INTO admin_demo_notes (user_id, pattern, title, body)
		VALUES ($1, $2, $3, $4)
		RETURNING id, user_id, pattern, title, body, created_at
	`
	err := h.pool.QueryRow(r.Context(), query, userID, req.Pattern, req.Title, req.Body).Scan(
		&note.ID, &note.UserID, &note.Pattern, &note.Title, &note.Body, &note.CreatedAt,
	)
	if err != nil {
		http.Error(w, `{"error":"internal server error"}`, http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	_ = json.NewEncoder(w).Encode(note)
}

func (h *Handler) DeleteNote(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value(middleware.UserIDKey).(uuid.UUID)
	if !ok {
		http.Error(w, `{"error":"unauthorized"}`, http.StatusUnauthorized)
		return
	}

	noteID, err := uuid.Parse(r.PathValue("id"))
	if err != nil {
		http.Error(w, `{"error":"invalid id"}`, http.StatusBadRequest)
		return
	}

	tag, err := h.pool.Exec(r.Context(),
		`DELETE FROM admin_demo_notes WHERE id = $1 AND user_id = $2`, noteID, userID)
	if err != nil {
		http.Error(w, `{"error":"internal server error"}`, http.StatusInternalServerError)
		return
	}
	if tag.RowsAffected() == 0 {
		http.Error(w, `{"error":"note not found"}`, http.StatusNotFound)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]string{"status": "deleted"})
}

func validPattern(pattern string) bool {
	switch pattern {
	case "mvp", "mvc", "mvvm":
		return true
	default:
		return false
	}
}
