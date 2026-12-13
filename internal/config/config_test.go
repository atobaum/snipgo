package config

import (
	"os"
	"path/filepath"
	"testing"
)

func TestDefaultConfig(t *testing.T) {
	cfg := DefaultConfig()

	if cfg == nil {
		t.Fatal("DefaultConfig() returned nil")
	}

	if cfg.DataDirectory == "" {
		t.Error("DefaultConfig() DataDirectory is empty")
	}

	// Verify it contains ~/.config/snipgo/snippets (with ~, not expanded)
	expected := "~/.config/snipgo/snippets"
	if cfg.DataDirectory != expected {
		t.Errorf("DefaultConfig() DataDirectory = %v, want %v", cfg.DataDirectory, expected)
	}
}

func TestLoadConfig(t *testing.T) {
	// Save original environment
	originalConfigPathEnv := os.Getenv("SNIPGO_CONFIG_PATH")
	defer func() {
		os.Setenv("SNIPGO_CONFIG_PATH", originalConfigPathEnv)
	}()

	// Create temporary directory for config file
	tmpDir, err := os.MkdirTemp("", "snipgo_test_*")
	if err != nil {
		t.Fatalf("Failed to create temp dir: %v", err)
	}
	defer os.RemoveAll(tmpDir)

	tests := []struct {
		name    string
		setup   func() error
		cleanup func() error
		wantDir string
		wantErr bool
	}{
		{
			name: "no config file",
			setup: func() error {
				os.Unsetenv("SNIPGO_CONFIG_PATH")
				// Remove config file if exists
				homeDir, _ := os.UserHomeDir()
				configPath := filepath.Join(homeDir, ".config", "snipgo", "config.yaml")
				os.Remove(configPath)
				return nil
			},
			cleanup: func() error {
				return nil
			},
			wantDir: "", // Will use default
			wantErr: false,
		},
		{
			name: "config file exists with valid YAML",
			setup: func() error {
				// Use temp directory instead of home directory
				testConfigPath := filepath.Join(tmpDir, "test-config.yaml")
				content := "data_directory: " + tmpDir + "\n"
				if err := os.WriteFile(testConfigPath, []byte(content), 0644); err != nil {
					return err
				}
				os.Setenv("SNIPGO_CONFIG_PATH", testConfigPath)
				return nil
			},
			cleanup: func() error {
				os.Unsetenv("SNIPGO_CONFIG_PATH")
				return nil
			},
			wantDir: tmpDir,
			wantErr: false,
		},
		{
			name: "config file with invalid YAML",
			setup: func() error {
				// Use temp directory instead of home directory
				testConfigPath := filepath.Join(tmpDir, "invalid-config.yaml")
				content := "invalid: [unclosed\n"
				if err := os.WriteFile(testConfigPath, []byte(content), 0644); err != nil {
					return err
				}
				os.Setenv("SNIPGO_CONFIG_PATH", testConfigPath)
				return nil
			},
			cleanup: func() error {
				os.Unsetenv("SNIPGO_CONFIG_PATH")
				return nil
			},
			wantDir: "",   // Will use default
			wantErr: true, // LoadConfig returns error on parse error
		},
		{
			name: "config file with empty data_directory",
			setup: func() error {
				// Use temp directory instead of home directory
				testConfigPath := filepath.Join(tmpDir, "empty-config.yaml")
				content := "data_directory: \"\"\n"
				if err := os.WriteFile(testConfigPath, []byte(content), 0644); err != nil {
					return err
				}
				os.Setenv("SNIPGO_CONFIG_PATH", testConfigPath)
				return nil
			},
			cleanup: func() error {
				os.Unsetenv("SNIPGO_CONFIG_PATH")
				return nil
			},
			wantDir: "", // Empty string means use default
			wantErr: false,
		},
		{
			name: "config file path from environment variable",
			setup: func() error {
				// Create custom config file in temp dir
				customConfigPath := filepath.Join(tmpDir, "custom-config.yaml")
				content := "data_directory: " + tmpDir + "\n"
				if err := os.WriteFile(customConfigPath, []byte(content), 0644); err != nil {
					return err
				}
				os.Setenv("SNIPGO_CONFIG_PATH", customConfigPath)
				return nil
			},
			cleanup: func() error {
				os.Unsetenv("SNIPGO_CONFIG_PATH")
				return nil
			},
			wantDir: tmpDir,
			wantErr: false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.setup(); err != nil {
				t.Fatalf("Setup failed: %v", err)
			}

			cfg, err := LoadConfig()

			if (err != nil) != tt.wantErr {
				t.Errorf("LoadConfig() error = %v, wantErr %v", err, tt.wantErr)
				if tt.cleanup != nil {
					tt.cleanup()
				}
				return
			}

			if tt.wantErr {
				if tt.cleanup != nil {
					tt.cleanup()
				}
				return
			}

			if cfg == nil {
				t.Error("LoadConfig() returned nil config")
				if tt.cleanup != nil {
					tt.cleanup()
				}
				return
			}

			if tt.wantDir != "" {
				if cfg.DataDirectory != tt.wantDir {
					t.Errorf("LoadConfig() DataDirectory = %v, want %v", cfg.DataDirectory, tt.wantDir)
				}
			} else {
				// Verify default is used (expanded, not literal ~)
				homeDir, _ := os.UserHomeDir()
				expected := filepath.Join(homeDir, ".config", "snipgo", "snippets")
				if cfg.DataDirectory != expected {
					t.Errorf("LoadConfig() DataDirectory = %v, want default %v", cfg.DataDirectory, expected)
				}
			}

			if tt.cleanup != nil {
				if err := tt.cleanup(); err != nil {
					t.Logf("Cleanup warning: %v", err)
				}
			}
		})
	}
}

func TestExpandPath(t *testing.T) {
	homeDir, _ := os.UserHomeDir()

	tests := []struct {
		name    string
		path    string
		setup   func() error
		cleanup func() error
		want    string
	}{
		{
			name: "expand ~",
			path: "~/.snipgo",
			want: filepath.Join(homeDir, ".snipgo"),
		},
		{
			name: "expand ~ with subpath",
			path: "~/test/path",
			want: filepath.Join(homeDir, "test", "path"),
		},
		{
			name: "expand environment variable",
			path: "$HOME/.snipgo",
			setup: func() error {
				return nil
			},
			want: filepath.Join(homeDir, ".snipgo"),
		},
		{
			name: "empty path",
			path: "",
			want: "",
		},
		{
			name: "normal path",
			path: "/tmp/test",
			want: "/tmp/test",
		},
		{
			name: "path with ~ in middle",
			path: "/tmp/~test",
			want: filepath.Clean("/tmp/~test"),
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if tt.setup != nil {
				if err := tt.setup(); err != nil {
					t.Fatalf("Setup failed: %v", err)
				}
			}

			got := expandPath(tt.path)

			if got != tt.want {
				t.Errorf("expandPath(%v) = %v, want %v", tt.path, got, tt.want)
			}

			if tt.cleanup != nil {
				if err := tt.cleanup(); err != nil {
					t.Logf("Cleanup warning: %v", err)
				}
			}
		})
	}
}

func TestGetConfigPath(t *testing.T) {
	// Save original environment
	originalEnv := os.Getenv("SNIPGO_CONFIG_PATH")
	defer os.Setenv("SNIPGO_CONFIG_PATH", originalEnv)

	tests := []struct {
		name     string
		setup    func() error
		cleanup  func() error
		wantPath string
		wantErr  bool
	}{
		{
			name: "environment variable set",
			setup: func() error {
				os.Setenv("SNIPGO_CONFIG_PATH", "/tmp/custom-config.yaml")
				return nil
			},
			cleanup: func() error {
				os.Unsetenv("SNIPGO_CONFIG_PATH")
				return nil
			},
			wantPath: "/tmp/custom-config.yaml",
			wantErr:  false,
		},
		{
			name: "no environment variable, use default",
			setup: func() error {
				os.Unsetenv("SNIPGO_CONFIG_PATH")
				return nil
			},
			cleanup: func() error {
				return nil
			},
			wantPath: "", // Will check against default
			wantErr:  false,
		},
		{
			name: "environment variable with ~ expansion",
			setup: func() error {
				os.Setenv("SNIPGO_CONFIG_PATH", "~/custom-config.yaml")
				return nil
			},
			cleanup: func() error {
				os.Unsetenv("SNIPGO_CONFIG_PATH")
				return nil
			},
			wantPath: "", // Will check against expanded path
			wantErr:  false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.setup(); err != nil {
				t.Fatalf("Setup failed: %v", err)
			}

			path, err := GetConfigPath()

			if (err != nil) != tt.wantErr {
				t.Errorf("GetConfigPath() error = %v, wantErr %v", err, tt.wantErr)
				if tt.cleanup != nil {
					tt.cleanup()
				}
				return
			}

			if tt.wantPath != "" {
				if path != tt.wantPath {
					t.Errorf("GetConfigPath() = %v, want %v", path, tt.wantPath)
				}
			} else {
				// Verify default path or expanded path
				if path == "" {
					t.Error("GetConfigPath() returned empty path")
				}
				if tt.name == "no environment variable, use default" {
					homeDir, _ := os.UserHomeDir()
					expected := filepath.Join(homeDir, ".config", "snipgo", "config.yaml")
					if path != expected {
						t.Errorf("GetConfigPath() = %v, want default %v", path, expected)
					}
				} else if tt.name == "environment variable with ~ expansion" {
					homeDir, _ := os.UserHomeDir()
					expected := filepath.Join(homeDir, "custom-config.yaml")
					if path != expected {
						t.Errorf("GetConfigPath() = %v, want expanded %v", path, expected)
					}
				}
			}

			if tt.cleanup != nil {
				if err := tt.cleanup(); err != nil {
					t.Logf("Cleanup warning: %v", err)
				}
			}
		})
	}
}

func TestSaveConfig(t *testing.T) {
	// Create temporary directory
	tmpDir, err := os.MkdirTemp("", "snipgo_test_*")
	if err != nil {
		t.Fatalf("Failed to create temp dir: %v", err)
	}
	defer os.RemoveAll(tmpDir)

	// Save original environment
	originalConfigPathEnv := os.Getenv("SNIPGO_CONFIG_PATH")
	defer os.Setenv("SNIPGO_CONFIG_PATH", originalConfigPathEnv)

	// Use temporary config path
	testConfigPath := filepath.Join(tmpDir, "config.yaml")
	os.Setenv("SNIPGO_CONFIG_PATH", testConfigPath)

	tests := []struct {
		name    string
		config  *Config
		wantErr bool
	}{
		{
			name: "save valid config",
			config: &Config{
				DataDirectory: tmpDir,
			},
			wantErr: false,
		},
		{
			name: "save config with empty data_directory",
			config: &Config{
				DataDirectory: "",
			},
			wantErr: false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Remove config file if exists
			os.Remove(testConfigPath)

			err := SaveConfig(tt.config)

			if (err != nil) != tt.wantErr {
				t.Errorf("SaveConfig() error = %v, wantErr %v", err, tt.wantErr)
				return
			}

			if !tt.wantErr {
				// Verify file was created
				if _, err := os.Stat(testConfigPath); os.IsNotExist(err) {
					t.Error("SaveConfig() did not create config file")
					return
				}

				// Verify content
				content, err := os.ReadFile(testConfigPath)
				if err != nil {
					t.Fatalf("Failed to read config file: %v", err)
				}

				if len(content) == 0 {
					t.Error("SaveConfig() created empty config file")
				}

				// Verify it contains data_directory
				contentStr := string(content)
				if !contains(contentStr, "data_directory") {
					t.Error("SaveConfig() config file does not contain data_directory")
				}
			}
		})
	}
}

// Helper function
func contains(s, substr string) bool {
	for i := 0; i <= len(s)-len(substr); i++ {
		if s[i:i+len(substr)] == substr {
			return true
		}
	}
	return false
}

func writeConfig(t *testing.T, content string) {
	t.Helper()
	path := filepath.Join(t.TempDir(), "config.yaml")
	if err := os.WriteFile(path, []byte(content), 0644); err != nil {
		t.Fatal(err)
	}
	t.Setenv("SNIPGO_CONFIG_PATH", path)
}

func TestLoadConfig_Sync(t *testing.T) {
	tests := []struct {
		name    string
		content string
		want    SyncConfig
	}{
		{name: "missing sync block uses defaults", content: "data_directory: /tmp/s\n", want: SyncConfig{Enabled: false, IntervalMinutes: 10, Conflict: "manual"}},
		{name: "full sync block", content: "sync:\n  enabled: true\n  interval_minutes: 5\n  conflict: remote\n", want: SyncConfig{Enabled: true, IntervalMinutes: 5, Conflict: "remote"}},
		{name: "partial sync block keeps other defaults", content: "sync:\n  enabled: true\n", want: SyncConfig{Enabled: true, IntervalMinutes: 10, Conflict: "manual"}},
		{name: "invalid interval falls back", content: "sync:\n  interval_minutes: 0\n", want: SyncConfig{IntervalMinutes: 10, Conflict: "manual"}},
		{name: "invalid conflict falls back", content: "sync:\n  conflict: theirs\n", want: SyncConfig{IntervalMinutes: 10, Conflict: "manual"}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			writeConfig(t, tt.content)
			cfg, err := LoadConfig()
			if err != nil {
				t.Fatalf("LoadConfig: %v", err)
			}
			if cfg.Sync != tt.want {
				t.Errorf("Sync = %+v, want %+v", cfg.Sync, tt.want)
			}
		})
	}
}

func TestSetValue(t *testing.T) {
	tests := []struct {
		name    string
		key     string
		value   string
		check   func(c *Config) bool
		wantErr bool
	}{
		{name: "data directory", key: "data_directory", value: "/x", check: func(c *Config) bool { return c.DataDirectory == "/x" }},
		{name: "enable sync", key: "sync.enabled", value: "true", check: func(c *Config) bool { return c.Sync.Enabled }},
		{name: "interval", key: "sync.interval_minutes", value: "15", check: func(c *Config) bool { return c.Sync.IntervalMinutes == 15 }},
		{name: "conflict", key: "sync.conflict", value: "local", check: func(c *Config) bool { return c.Sync.Conflict == "local" }},
		{name: "bad bool", key: "sync.enabled", value: "yes please", wantErr: true},
		{name: "interval too small", key: "sync.interval_minutes", value: "0", wantErr: true},
		{name: "interval not a number", key: "sync.interval_minutes", value: "ten", wantErr: true},
		{name: "bad conflict", key: "sync.conflict", value: "theirs", wantErr: true},
		{name: "unknown key", key: "sync.nope", value: "1", wantErr: true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			cfg := DefaultConfig()
			err := SetValue(cfg, tt.key, tt.value)
			if tt.wantErr {
				if err == nil {
					t.Fatalf("SetValue(%q, %q) = nil, want error", tt.key, tt.value)
				}
				return
			}
			if err != nil {
				t.Fatalf("SetValue: %v", err)
			}
			if !tt.check(cfg) {
				t.Errorf("SetValue(%q, %q) did not apply: %+v", tt.key, tt.value, cfg)
			}
		})
	}
}

func TestSaveConfig_RoundTripsSync(t *testing.T) {
	writeConfig(t, "")
	cfg := DefaultConfig()
	cfg.Sync = SyncConfig{Enabled: true, IntervalMinutes: 3, Conflict: "local"}
	if err := SaveConfig(cfg); err != nil {
		t.Fatal(err)
	}
	loaded, err := LoadConfig()
	if err != nil {
		t.Fatal(err)
	}
	if loaded.Sync != cfg.Sync {
		t.Errorf("round trip Sync = %+v, want %+v", loaded.Sync, cfg.Sync)
	}
}

func TestLoadConfig_Appearance(t *testing.T) {
	tests := []struct {
		name    string
		content string
		want    AppearanceConfig
	}{
		{name: "missing block uses defaults", content: "data_directory: /tmp/s\n", want: DefaultAppearanceConfig()},
		{
			name:    "full block",
			content: "appearance:\n  theme: dark\n  editor_theme: dracula\n  editor_font_family: Fira Code\n  editor_font_size: 16\n  line_numbers: false\n",
			want:    AppearanceConfig{Theme: "dark", EditorTheme: "dracula", EditorFontFamily: "Fira Code", EditorFontSize: 16, LineNumbers: false},
		},
		{
			name:    "partial block keeps other defaults",
			content: "appearance:\n  theme: light\n",
			want:    AppearanceConfig{Theme: "light", EditorTheme: "default", EditorFontSize: 14, LineNumbers: true},
		},
		{
			name:    "invalid values fall back",
			content: "appearance:\n  theme: purple\n  editor_theme: nope\n  editor_font_size: 99\n",
			want:    DefaultAppearanceConfig(),
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			writeConfig(t, tt.content)
			cfg, err := LoadConfig()
			if err != nil {
				t.Fatalf("LoadConfig: %v", err)
			}
			if cfg.Appearance != tt.want {
				t.Errorf("Appearance = %+v, want %+v", cfg.Appearance, tt.want)
			}
		})
	}
}

func TestValidateAppearance(t *testing.T) {
	valid := DefaultAppearanceConfig()
	tests := []struct {
		name    string
		modify  func(a *AppearanceConfig)
		wantErr bool
	}{
		{name: "defaults", modify: func(a *AppearanceConfig) {}},
		{name: "every editor theme", modify: func(a *AppearanceConfig) { a.EditorTheme = EditorThemes[len(EditorThemes)-1] }},
		{name: "min font size", modify: func(a *AppearanceConfig) { a.EditorFontSize = 8 }},
		{name: "max font size", modify: func(a *AppearanceConfig) { a.EditorFontSize = 32 }},
		{name: "bad theme", modify: func(a *AppearanceConfig) { a.Theme = "auto" }, wantErr: true},
		{name: "bad editor theme", modify: func(a *AppearanceConfig) { a.EditorTheme = "monokai" }, wantErr: true},
		{name: "font too small", modify: func(a *AppearanceConfig) { a.EditorFontSize = 7 }, wantErr: true},
		{name: "font too large", modify: func(a *AppearanceConfig) { a.EditorFontSize = 33 }, wantErr: true},
		{name: "font family with newline", modify: func(a *AppearanceConfig) { a.EditorFontFamily = "a\nb" }, wantErr: true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			a := valid
			tt.modify(&a)
			err := ValidateAppearance(a)
			if (err != nil) != tt.wantErr {
				t.Errorf("ValidateAppearance(%+v) error = %v, wantErr %v", a, err, tt.wantErr)
			}
		})
	}
}

func TestSetValue_Appearance(t *testing.T) {
	tests := []struct {
		name    string
		key     string
		value   string
		check   func(c *Config) bool
		wantErr bool
	}{
		{name: "theme", key: "appearance.theme", value: "dark", check: func(c *Config) bool { return c.Appearance.Theme == "dark" }},
		{name: "editor theme", key: "appearance.editor_theme", value: "nord", check: func(c *Config) bool { return c.Appearance.EditorTheme == "nord" }},
		{name: "font family", key: "appearance.editor_font_family", value: " JetBrains Mono ", check: func(c *Config) bool { return c.Appearance.EditorFontFamily == "JetBrains Mono" }},
		{name: "font size", key: "appearance.editor_font_size", value: "18", check: func(c *Config) bool { return c.Appearance.EditorFontSize == 18 }},
		{name: "line numbers", key: "appearance.line_numbers", value: "false", check: func(c *Config) bool { return !c.Appearance.LineNumbers }},
		{name: "bad theme", key: "appearance.theme", value: "auto", wantErr: true},
		{name: "bad editor theme", key: "appearance.editor_theme", value: "monokai", wantErr: true},
		{name: "font size not a number", key: "appearance.editor_font_size", value: "big", wantErr: true},
		{name: "font size out of range", key: "appearance.editor_font_size", value: "40", wantErr: true},
		{name: "bad bool", key: "appearance.line_numbers", value: "maybe", wantErr: true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			cfg := DefaultConfig()
			err := SetValue(cfg, tt.key, tt.value)
			if tt.wantErr {
				if err == nil {
					t.Fatalf("SetValue(%q, %q) = nil, want error", tt.key, tt.value)
				}
				return
			}
			if err != nil {
				t.Fatalf("SetValue: %v", err)
			}
			if !tt.check(cfg) {
				t.Errorf("SetValue(%q, %q) did not apply: %+v", tt.key, tt.value, cfg.Appearance)
			}
		})
	}
}

func TestSaveConfig_RoundTripsAppearance(t *testing.T) {
	writeConfig(t, "")
	cfg := DefaultConfig()
	cfg.Appearance = AppearanceConfig{Theme: "light", EditorTheme: "github-dark", EditorFontFamily: "Menlo", EditorFontSize: 12, LineNumbers: false}
	if err := SaveConfig(cfg); err != nil {
		t.Fatal(err)
	}
	loaded, err := LoadConfig()
	if err != nil {
		t.Fatal(err)
	}
	if loaded.Appearance != cfg.Appearance {
		t.Errorf("round trip Appearance = %+v, want %+v", loaded.Appearance, cfg.Appearance)
	}
}
