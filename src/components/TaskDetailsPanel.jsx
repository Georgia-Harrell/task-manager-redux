import { useEffect, useState } from "react";
import styles from "../styles/Todo.module.css";

/*
  TaskDetailsPanel:
  - Displays the currently selected task
  - Supports inline edit mode (local draft state & Save/Cancel)
  - Notifies parent via onSave/onClose (Redux updates happen upstream)
*/
function TaskDetailsPanel({ task, onClose, onSave, autoEdit = false, onAutoEditConsumed }) {
  const [isEditing, setIsEditing] = useState(false);

  // Local drafts while editing (kept here so we can cancel without mutating Redux)
  const [editedTitle, setEditedTitle] = useState("");
  const [editedDueDate, setEditedDueDate] = useState("");
  const [editedDescription, setEditedDescription] = useState("");

  // 1) When task changes, load drafts and default to view mode
  useEffect(() => {
    if (!task) return;

    setIsEditing(false);
    setEditedTitle(task.title || "");
    setEditedDueDate(task.dueDate || "");
    setEditedDescription(task.description || "");
  }, [task]);

  // 2) If autoEdit is requested, switch to edit mode once and consume the flag
  useEffect(() => {
    if (!autoEdit) return;

    setIsEditing(true);
    onAutoEditConsumed?.();
  }, [autoEdit]);

  if (!task) return null;

  const handleSave = () => {
    // Minimal validation: title is required
    if (!editedTitle.trim()) return;

    onSave({
      id: task.id,
      title: editedTitle.trim(),
      dueDate: editedDueDate || null,
      description: editedDescription.trim(),
    });

    setIsEditing(false);
  };

  // Cancel restores drafts from the current task (discard local changes)
  const handleCancel = () => {
    setIsEditing(false);
    setEditedTitle(task.title || "");
    setEditedDueDate(task.dueDate || "");
    setEditedDescription(task.description || "");
  };

  return (
    <aside className={styles.detailsPanel} aria-label="Task details">
      <div className={styles.detailsHeader}>
        <h2 className={styles.detailsTitle}>Task Details</h2>

        <div className={styles.detailsButtonRow}>
          {!isEditing ? (
            <button
              className={styles.detailsActionButton}
              onClick={() => setIsEditing(true)}
              type="button"
            >
              Edit
            </button>
          ) : (
            <>
              <button
                className={styles.detailsActionButton}
                onClick={handleSave}
                type="button"
              >
                Save
              </button>

              <button
                className={styles.detailsActionButton}
                onClick={handleCancel}
                type="button"
              >
                Cancel
              </button>
            </>
          )}

          <button
            className={styles.detailsCloseButton}
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>
      </div>

      <div className={styles.detailsBody}>
        <p className={styles.detailsRow}>
          <span className={styles.detailsLabel}>Status:</span>{" "}
          {task.completed ? "Completed" : "Pending"}
        </p>

        {!isEditing ? (
          <>
            <p className={styles.detailsRow}>
              <span className={styles.detailsLabel}>Title:</span> {task.title}
            </p>

            <p className={styles.detailsRow}>
              <span className={styles.detailsLabel}>Due date:</span>{" "}
              {task.dueDate ?? "No due date"}
            </p>

            <p className={styles.detailsRow}>
              <span className={styles.detailsLabel}>Description:</span>{" "}
              {task.description ? task.description : "No description"}
            </p>
          </>
        ) : (
          <>
            <label className={styles.detailsField}>
              <span className={styles.detailsLabel}>Title</span>
              <input
              type="text"
                value={editedTitle}
                onChange={(event) => setEditedTitle(event.target.value)}
              />
            </label>

            <label className={styles.detailsField}>
              <span className={styles.detailsLabel}>Due date</span>
              <input
                type="date"
                value={editedDueDate}
                onChange={(event) => setEditedDueDate(event.target.value)}
              />
            </label>

            <label className={styles.detailsField}>
              <span className={styles.detailsLabel}>Description</span>
              <textarea
                className={styles.detailsTextarea}
                value={editedDescription}
                onChange={(event) => setEditedDescription(event.target.value)}
                rows={4}
              />
            </label>
          </>
        )}                
      </div>
    </aside>
  );
}

export default TaskDetailsPanel;