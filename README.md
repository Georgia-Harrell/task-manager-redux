# Task Manager + Redux

A feature-rich task management app demonstrating advanced **Redux Toolkit** patterns.

## Features

- Add, edit, delete, and toggle tasks complete
- **Debounced search** across all tasks
- Filter by status: All / Pending / Completed
- Task detail side panel
- Pagination for large task lists
- Async thunks for loading and saving tasks
- Full **LocalStorage** persistence across sessions

## Tech Stack

**React** · **Redux Toolkit** · **Async Thunks** · **Vite**

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Project Structure

```
src/
├── components/     # TaskList, TaskCard, SearchBar, Filters, Pagination
├── pages/          # Main app page
├── store/          # Redux store configuration
└── slices/         # tasksSlice (actions, reducers, async thunks)
```

---

Built for Front-End Development coursework at Troy University.
