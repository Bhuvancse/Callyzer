# Callyzer - Call Analytics Dashboard PRD

## Original Problem Statement
Build App and dashboard exactly like Callyzer - a call analytics platform

## User Choices
- All core features: Call logging (incoming/outgoing/missed/rejected), Team/employee performance tracking, Lead management with call history
- User roles: Both single user (personal analytics) AND Admin + Team members (business use)
- Reports: Dashboard view + Export to CSV/Excel + PDF reports
- Authentication: JWT-based custom auth
- Design: Light theme with blue color scheme

## Architecture

### Backend (FastAPI + MongoDB)
- **Auth**: JWT-based authentication with 24-hour token expiration
- **Collections**: users, teams, calls, leads
- **API Routes**: 
  - `/api/auth/*` - Registration, Login, Profile
  - `/api/calls/*` - CRUD for call logs
  - `/api/leads/*` - CRUD for lead management
  - `/api/teams/*` - Team management
  - `/api/analytics/*` - Dashboard stats, charts, performance
  - `/api/export/*` - CSV exports

### Frontend (React + Shadcn UI)
- **Pages**: Login, Register, Dashboard, Calls, Leads, Team, Reports, Settings
- **Design System**: Electric Azure (#0066FF) primary, Outfit/Public Sans fonts

## User Personas

### 1. Sales Team Admin
- Creates and manages teams
- Monitors all team member performance
- Exports reports for analysis
- Assigns leads to team members

### 2. Individual User (Team Member)
- Logs personal calls
- Manages assigned leads
- Views personal analytics

## Core Requirements (Static)
1. ✅ JWT Authentication (login/register)
2. ✅ Call logging with types (incoming/outgoing/missed/rejected)
3. ✅ Dashboard with real-time analytics
4. ✅ Lead management with status tracking
5. ✅ Team management (admin only)
6. ✅ Employee performance tracking
7. ✅ CSV export for calls and leads
8. ✅ Date range filtering for reports

## What's Been Implemented (Feb 2, 2026)

### Backend
- Full authentication system with JWT
- CRUD APIs for calls, leads, teams
- Analytics endpoints (dashboard stats, chart data, top callers)
- Employee performance tracking
- CSV export functionality

### Frontend
- Login/Register pages with split layout design
- Dashboard with:
  - Metric cards (total, incoming, outgoing, missed, rejected, connected rate)
  - Call trends chart (7/14/30/90 day views)
  - Top performers table
  - Quick stats section
- Call Logs page with filtering, search, add/delete
- Leads page with card grid, add/edit/delete, status filtering
- Team Management with member list, performance bars, summary table
- Reports page with date range picker and CSV exports
- Settings page with profile info and notification toggles

## Prioritized Backlog

### P0 - Critical (Completed)
- ✅ User authentication
- ✅ Call CRUD operations
- ✅ Dashboard analytics
- ✅ Lead management
- ✅ Team management

### P1 - High Priority
- [ ] PDF report generation
- [ ] Email notifications for daily/weekly reports
- [ ] Mobile responsive improvements

### P2 - Medium Priority
- [ ] Dark mode toggle
- [ ] Advanced filters (date range, multiple conditions)
- [ ] Bulk import calls via CSV
- [ ] Call recording integration

### P3 - Nice to Have
- [ ] Two-factor authentication
- [ ] API integrations (CRM sync)
- [ ] Real-time call notifications
- [ ] Custom dashboard widgets

## Next Tasks
1. Add PDF export functionality
2. Implement daily/weekly email reports
3. Add more chart types (pie chart for call distribution)
4. Consider adding call recording upload feature
