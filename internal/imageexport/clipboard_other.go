//go:build !darwin

package imageexport

import (
	"context"
	"errors"
)

// CopyPNG puts PNG data on the system clipboard.
func CopyPNG(_ context.Context, _ []byte) error {
	return errors.New("copying images to the clipboard is only supported on macOS")
}
