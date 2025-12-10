# BUG NOTE — Node Form State Leakage

## 🐞 Problem

When switching between two nodes in the workflow graph, the NodeConfigPanel continued to display stale form values from the previously selected node. This caused incorrect updates and unexpected UI behavior because edits were inadvertently applied to the wrong workflow node.

## 🔍 Diagnosis

The form component maintained local React state that persisted across node selections. Because React reused the same component instance, the panel did not reset when `selectedNodeId` changed, so `useState` still referenced the old node data.

## 🛠️ Fix

Implemented the following corrections:

1. **Keyed the form by nodeId**  
   Ensures React remounts the configuration form whenever a different workflow node becomes active (`key={selectedNodeId}`).

2. **Synced form state via `useEffect`**  
   Every `selectedNodeId` change reinitializes local form state from `node.data`, eliminating stale state.

3. **Centralized updates using `useFlowState.updateNodeData`**  
   All persistence now flows through the global workflow state, guaranteeing immutability and preventing leakage between nodes.

Result: selecting a new node always renders a clean form, and saved changes apply to the correct workflow entity.

