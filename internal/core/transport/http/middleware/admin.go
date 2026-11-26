package http

import (
	"context"
	"errors"
	"net/http"

	"messenger/internal/db"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

const TokenCookieName = "bipchat_token"

// AdminMiddleware пускает дальше только пользователей с ролью admin.
// Должен идти после AuthMiddleware: user_id уже лежит в контексте.
func AdminMiddleware(pool *db.Pool) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			userID, ok := r.Context().Value(UserIDKey).(uuid.UUID)
			if !ok || !isAdmin(r.Context(), pool, userID) {
				http.Error(w, `{"error":"нет доступа"}`, http.StatusForbidden)
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

// AdminPageGuard защищает статические страницы /admin/.
// Браузер не присылает Authorization header при обычном переходе по ссылке,
// поэтому здесь используется cookie, выставляемая при логине.
func AdminPageGuard(jwtSecret string, pool *db.Pool) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			cookie, err := r.Cookie(TokenCookieName)
			if err != nil {
				http.Redirect(w, r, "/login.html", http.StatusFound)
				return
			}

			userID, err := userIDFromToken(cookie.Value, jwtSecret)
			if err != nil || !isAdmin(r.Context(), pool, userID) {
				http.Redirect(w, r, "/login.html", http.StatusFound)
				return
			}

			next.ServeHTTP(w, r)
		})
	}
}

func userIDFromToken(tokenString, jwtSecret string) (uuid.UUID, error) {
	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, jwt.ErrSignatureInvalid
		}
		return []byte(jwtSecret), nil
	})
	if err != nil || !token.Valid {
		return uuid.Nil, jwt.ErrTokenInvalidClaims
	}

	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return uuid.Nil, jwt.ErrTokenInvalidClaims
	}
	return parseUserID(claims["user_id"])
}

func isAdmin(ctx context.Context, pool *db.Pool, userID uuid.UUID) bool {
	var role string
	err := pool.QueryRow(ctx, `SELECT COALESCE(role, 'user') FROM users WHERE id = $1`, userID).Scan(&role)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return false
	}
	return role == "admin"
}
