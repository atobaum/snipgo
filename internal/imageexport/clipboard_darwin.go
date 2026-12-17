package imageexport

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"strings"
)

// CopyPNG puts PNG data on the system clipboard.
func CopyPNG(ctx context.Context, data []byte) error {
	f, err := os.CreateTemp("", "snipgo-*.png")
	if err != nil {
		return fmt.Errorf("failed to create temp image: %w", err)
	}
	defer os.Remove(f.Name())
	if _, err := f.Write(data); err != nil {
		f.Close()
		return fmt.Errorf("failed to write temp image: %w", err)
	}
	if err := f.Close(); err != nil {
		return fmt.Errorf("failed to write temp image: %w", err)
	}
	out, err := exec.CommandContext(ctx, "osascript", "-e", clipboardScript(f.Name())).CombinedOutput()
	if err != nil {
		return fmt.Errorf("failed to copy image to clipboard: %w: %s", err, strings.TrimSpace(string(out)))
	}
	return nil
}
