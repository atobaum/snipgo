// Package imageexport handles PNG images rendered by the GUI for saving and copying.
package imageexport

import (
	"bytes"
	"encoding/base64"
	"errors"
	"fmt"
	"path/filepath"
	"strings"
)

const pngDataURLPrefix = "data:image/png;base64,"

var pngSignature = []byte("\x89PNG\r\n\x1a\n")

// DecodePNGDataURL returns the PNG bytes of a base64 PNG data URL.
func DecodePNGDataURL(dataURL string) ([]byte, error) {
	encoded, ok := strings.CutPrefix(dataURL, pngDataURLPrefix)
	if !ok {
		return nil, errors.New("image is not a PNG data URL")
	}
	data, err := base64.StdEncoding.DecodeString(encoded)
	if err != nil {
		return nil, fmt.Errorf("failed to decode image: %w", err)
	}
	if !bytes.HasPrefix(data, pngSignature) {
		return nil, errors.New("image data is not a PNG")
	}
	return data, nil
}

// FileName suggests a PNG file name for a snippet title.
func FileName(title string) string {
	name := strings.TrimSpace(title)
	if name == "" {
		name = "snippet"
	}
	name = strings.Map(func(r rune) rune {
		if strings.ContainsRune(`/\:*?"<>|`, r) {
			return '_'
		}
		return r
	}, name)
	return name + ".png"
}

// WithPNGExt adds a .png extension unless the path already has one.
func WithPNGExt(path string) string {
	if strings.EqualFold(filepath.Ext(path), ".png") {
		return path
	}
	return path + ".png"
}

func clipboardScript(path string) string {
	escaped := strings.NewReplacer(`\`, `\\`, `"`, `\"`).Replace(path)
	return fmt.Sprintf(`set the clipboard to (read (POSIX file "%s") as «class PNGf»)`, escaped)
}
