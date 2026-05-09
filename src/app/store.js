import { configureStore } from "@reduxjs/toolkit";
import tasksReducer from "../features/tasks/tasksSlice";

// Configures the Redux store and registers the tasks slice reducer

export const store = configureStore({
  reducer: {
    tasks: tasksReducer,
  },
});