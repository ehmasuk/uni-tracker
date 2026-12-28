# global-ui-kit Specification

## Purpose

Provides a shared, light-mode-only set of accessible UI primitives and a root-mounted toast host so all later tracker features use consistent controls and global feedback.

## Requirements

### Requirement: Light mode only

The application SHALL render exclusively in light mode with no dark theme, system-theme switching, or dark-mode toggle. Theme tokens and component styles MUST resolve to light colors on every route.

#### Scenario: Loading any route
- **WHEN** a user opens the app in a browser configured for dark mode
- **THEN** the page renders with light backgrounds, light surfaces, and dark foreground text
- **AND** no control or keyboard shortcut switches the app to dark mode

### Requirement: Reusable form and display primitives

The UI kit SHALL provide local, reusable primitives for text input, long text, checkbox, select, labeled fields, badges, separators, alerts, tooltips, skeletons, tabs, and scroll containers so feature code does not redefine basic controls.

#### Scenario: Building a feature form
- **WHEN** a later feature needs labeled text, long-text, checkbox, or select controls
- **THEN** it imports the shared primitives from one consistent location
- **AND** the controls use the same light-mode tokens and focus styles

#### Scenario: Showing loading or informational states
- **WHEN** a later feature shows placeholder loading content, a banner, or grouped sections
- **THEN** it uses the shared skeleton, alert, tabs, or separator primitives

### Requirement: Menus, dialogs, and popovers

The UI kit SHALL provide overlay primitives for dropdown menus, dialogs, and popovers with keyboard and pointer dismissal, usable on desktop and mobile touch screens.

#### Scenario: Opening a row action menu
- **WHEN** a user opens a dropdown menu or popover
- **THEN** the overlay appears above page content with readable light-mode contrast
- **AND** keyboard navigation and dismissal work without custom feature code

### Requirement: Data table primitives

The UI kit SHALL provide table primitives that support horizontal scrolling of many columns without forcing the table to wrap or clip.

#### Scenario: Rendering a wide table
- **WHEN** a feature renders a table with more columns than fit the viewport
- **THEN** the container scrolls horizontally using the shared table primitives
- **AND** cell content stays readable in light mode

### Requirement: Global toast host

A toast host SHALL be mounted once in the root layout so every client feature can display global feedback, including messages with an action such as Undo, without mounting its own host.

#### Scenario: Triggering feedback from any feature
- **WHEN** a feature triggers a toast message or an Undo action toast
- **THEN** the toast appears in the light-mode toast host on the current route
- **AND** the action button is clickable and dismissible

### Requirement: Local component ownership

UI kit components SHALL live as checked-in source files in the project so feature work can adapt their styling and behavior without depending on a remote registry at runtime.

#### Scenario: Customizing a shared primitive
- **WHEN** a later phase adjusts spacing or tokens for a shared control
- **THEN** the change is made directly in the checked-in component file
- **AND** the app builds without contacting an external component registry
