## How to Push ResolveAI to GitHub

Since the terminal has an OS-level ACL issue preventing automated command execution,
run the following commands yourself in PowerShell or Command Prompt.

Open PowerShell and run these commands in order:

```powershell
cd "f:\projects\ResolveAI"

# Check if git is already initialized
git status

# --- IF git is NOT initialized (shows "not a git repository") ---
git init
git remote add origin https://github.com/Bunny276-luffy/Resolve-AI.git

# --- IF git IS initialized but has no remote ---
git remote add origin https://github.com/Bunny276-luffy/Resolve-AI.git

# --- IF git IS initialized and remote already exists ---
# (skip the two lines above)

# Stage all files
git add .

# Commit with a descriptive message
git commit -m "feat: UiPath AgentHack enterprise upgrade

- UiPath Orchestrator integration layer (integration/uipath.js)
- 500-ticket realistic incident dataset generator (js/dataset.js)
- Role-Based Access Control for 4 roles (Employee/IT Engineer/Manager/Admin)
- Hackathon Demo Mode (35s automated end-to-end walkthrough)
- Robot failure recovery overlay with retry animation
- CSV and JSON report exports
- Executive ROI dashboard (hours saved, cost, SLA, CSAT)
- Node.js REST backend with 6 API endpoints + offline fallback
- Client-side pagination (10 tickets/page)
- Dark/light theme toggle
- Incident details modal drawer
- Professional README, LICENSE, .gitignore, package.json, .env.example
- FINAL_AUDIT.md with readiness score 85/100
- Fixed: switchSettingsSection implicit event global (Firefox/Safari crash)
- Fixed: null guards on KPI DOM elements
- Fixed: live log search/filter event wiring
- Fixed: missing .history-title / .history-time CSS classes"

# Push to GitHub (use -u on first push to set upstream)
git push -u origin main

# If the branch is called 'master' instead of 'main':
# git push -u origin master

# If the push is rejected (repo has existing history), force push:
# git push -u origin main --force
```

## Troubleshooting

### Authentication error
GitHub no longer accepts passwords for git push.
Use a Personal Access Token (PAT):
1. Go to https://github.com/settings/tokens
2. Generate new token (classic) with `repo` scope
3. When prompted for password, paste the PAT instead

### Branch name mismatch
If you get "error: src refspec main does not match any":
```powershell
git branch -M main
git push -u origin main
```

### Remote already exists error
```powershell
git remote set-url origin https://github.com/Bunny276-luffy/Resolve-AI.git
```
