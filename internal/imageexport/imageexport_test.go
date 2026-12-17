package imageexport

import (
	"encoding/base64"
	"testing"
)

var pngBytes = append([]byte("\x89PNG\r\n\x1a\n"), []byte("rest")...)

func TestDecodePNGDataURL(t *testing.T) {
	valid := "data:image/png;base64," + base64.StdEncoding.EncodeToString(pngBytes)
	tests := []struct {
		name    string
		input   string
		want    []byte
		wantErr bool
	}{
		{name: "valid png data url", input: valid, want: pngBytes},
		{name: "missing prefix", input: base64.StdEncoding.EncodeToString(pngBytes), wantErr: true},
		{name: "jpeg data url", input: "data:image/jpeg;base64," + base64.StdEncoding.EncodeToString(pngBytes), wantErr: true},
		{name: "bad base64", input: "data:image/png;base64,!!!", wantErr: true},
		{name: "not a png", input: "data:image/png;base64," + base64.StdEncoding.EncodeToString([]byte("hello")), wantErr: true},
		{name: "empty", input: "", wantErr: true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := DecodePNGDataURL(tt.input)
			if tt.wantErr {
				if err == nil {
					t.Fatalf("DecodePNGDataURL() = %q, want error", got)
				}
				return
			}
			if err != nil {
				t.Fatalf("DecodePNGDataURL() error = %v", err)
			}
			if string(got) != string(tt.want) {
				t.Errorf("DecodePNGDataURL() = %q, want %q", got, tt.want)
			}
		})
	}
}

func TestFileName(t *testing.T) {
	tests := []struct {
		title string
		want  string
	}{
		{title: "Docker Compose Setup", want: "Docker Compose Setup.png"},
		{title: "a/b\\c:d*e?f\"g<h>i|j", want: "a_b_c_d_e_f_g_h_i_j.png"},
		{title: "  spaced  ", want: "spaced.png"},
		{title: "", want: "snippet.png"},
		{title: "///", want: "___.png"},
	}
	for _, tt := range tests {
		t.Run(tt.title, func(t *testing.T) {
			if got := FileName(tt.title); got != tt.want {
				t.Errorf("FileName(%q) = %q, want %q", tt.title, got, tt.want)
			}
		})
	}
}

func TestWithPNGExt(t *testing.T) {
	tests := []struct {
		path string
		want string
	}{
		{path: "/tmp/a.png", want: "/tmp/a.png"},
		{path: "/tmp/a.PNG", want: "/tmp/a.PNG"},
		{path: "/tmp/a", want: "/tmp/a.png"},
		{path: "/tmp/a.txt", want: "/tmp/a.txt.png"},
	}
	for _, tt := range tests {
		t.Run(tt.path, func(t *testing.T) {
			if got := WithPNGExt(tt.path); got != tt.want {
				t.Errorf("WithPNGExt(%q) = %q, want %q", tt.path, got, tt.want)
			}
		})
	}
}

func TestClipboardScript(t *testing.T) {
	got := clipboardScript("/tmp/x \"y\".png")
	want := `set the clipboard to (read (POSIX file "/tmp/x \"y\".png") as «class PNGf»)`
	if got != want {
		t.Errorf("clipboardScript() = %q, want %q", got, want)
	}
}
