import { createSlice, nanoid, createAsyncThunk } from "@reduxjs/toolkit";
import { readTasksFromStorage, writeTasksToStorage } from "../../utils/tasksStorage";

/*
  Redux Toolkit slice for Task Manager:
  - Central Redux state for tasks and task-related UI state.
  - Handles CRUD operations, filtering, selection, and persistence lifecycle.
*/

/* Load persisted tasks on app startup */
export const loadTasks = createAsyncThunk("tasks/loadTasks", async () => {
  return readTasksFromStorage();
});

/* Persist tasks after changes settle (triggered by App.jsx) */
export const saveTasks = createAsyncThunk("tasks/saveTasks", async (tasksToSave) => {
  writeTasksToStorage(tasksToSave);
  return true;
});

const tasksSlice = createSlice({
  name: "tasks",
  initialState: {
    items: [],
    filter: "all",
    search: "",
    selectedTaskId: null,
    loadStatus: "idle",
    saveStatus: "idle",
  },
  reducers: {
    /* Create a new task with a generated id */
    addTask: {
      reducer(state, action) {
        state.items.push(action.payload);        
      },
      prepare({ title, dueDate, description = "" }) {
        return {
          payload: {
            id: nanoid(),
            title,
            completed: false,
            dueDate: dueDate || null,
            description,
          },
        };
      },
    },

    /* UI state */
    setFilter(state, action) {
      state.filter = action.payload;
    },
    setSearch(state, action) {
      state.search = action.payload;
    },
    selectTask(state, action) {
      state.selectedTaskId = action.payload;
    },
    clearSelectedTask(state) {
      state.selectedTaskId = null;
    },

    /* Task mutations */
    toggleCompleted(state, action) {
      const task = state.items.find((task) => task.id === action.payload);
      if (task) task.completed = !task.completed;
    },

    updateTask(state, action) {
      const { id, title, dueDate, description } = action.payload;

      const task = state.items.find((task) => task.id === id);
      if (!task) return;

      task.title = title;
      task.dueDate = dueDate || null;
      task.description = description || "";
    },

    /* Delete task (also clears selection if needed) */
    deleteTask(state, action) {
      const taskIdToDelete = action.payload;
      state.items = state.items.filter((task) => task.id !== taskIdToDelete);

      if (state.selectedTaskId === taskIdToDelete) {
        state.selectedTaskId = null;
      }
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(loadTasks.pending, (state) => {
        state.loadStatus = "loading";
      })
      .addCase(loadTasks.fulfilled, (state, action) => {
        state.loadStatus = "succeeded";
        state.items = action.payload;
      })
      .addCase(loadTasks.rejected, (state) => {
        state.loadStatus = "failed";
      })
      .addCase(saveTasks.pending, (state) => {
        state.saveStatus = "saving";
      })
      .addCase(saveTasks.fulfilled, (state) => {
        state.saveStatus = "saved";
      })
      .addCase(saveTasks.rejected, (state) => {
        state.saveStatus = "failed";
      });
  },
});

export const { 
  addTask, 
  toggleCompleted,
  updateTask, 
  deleteTask, 
  setFilter, 
  setSearch,
  selectTask,
  clearSelectedTask,
 } = tasksSlice.actions;
export default tasksSlice.reducer;