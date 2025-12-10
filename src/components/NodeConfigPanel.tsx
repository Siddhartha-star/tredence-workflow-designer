import { useFlowState } from "@/hooks/useFlowState";
import { suggestValues } from "@/services/aiMock";
import { getAutomations } from "@/services/api";
import {
  WorkflowNodeType,
  type ApprovalNodeData,
  type AutomationAction,
  type AutomationNodeData,
  type EndNodeData,
  type StartNodeData,
  type TaskNodeData,
  type WorkflowNodeData,
} from "@/types/nodes";
import { useCallback, useEffect, useMemo, useState, type FC } from "react";

type NodeDataFor<T extends WorkflowNodeType> = Extract<WorkflowNodeData, { type: T }>;

type ValidationErrors = Record<string, string>;

const PANEL_TITLES: Record<WorkflowNodeType, string> = {
  [WorkflowNodeType.Start]: "Start Node Settings",
  [WorkflowNodeType.Task]: "Task Node Settings",
  [WorkflowNodeType.Approval]: "Approval Node Settings",
  [WorkflowNodeType.Automation]: "Automation Node Settings",
  [WorkflowNodeType.End]: "End Node Settings",
};

const INPUT_CLASS =
  "border border-gray-300 rounded px-2 py-1 w-full text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700";
const LABEL_CLASS = "text-xs font-medium text-gray-600 dark:text-gray-300";
const SECTION_CLASS = "flex flex-col gap-3";
const SECTION_HEADER_CLASS = "text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400";

const cloneNodeData = <T extends WorkflowNodeData>(data: T): T => {
  if (typeof structuredClone === "function") {
    return structuredClone(data);
  }

  return JSON.parse(JSON.stringify(data)) as T;
};

const createUniqueKey = (base: string, record: Record<string, string>): string => {
  let index = 1;
  let key = base;
  const trimmedBase = base.trim() || "field";
  key = trimmedBase;
  while (Object.prototype.hasOwnProperty.call(record, key)) {
    key = `${trimmedBase}_${index}`;
    index += 1;
  }
  return key;
};

const validateForm = (data: WorkflowNodeData): ValidationErrors => {
  const errors: ValidationErrors = {};

  switch (data.type) {
    case WorkflowNodeType.Task:
      if (!data.title.trim()) {
        errors.title = "Task title is required";
      }
      break;
    case WorkflowNodeType.Automation: {
      if (!data.actionId) {
        errors.actionId = "Select an automation action";
      }
      const paramsErrors = Object.entries(data.params).reduce<Record<string, string>>((acc, [param, value]) => {
        if (!value.trim()) {
          acc[`params.${param}`] = "Value is required";
        }
        return acc;
      }, {});
      Object.assign(errors, paramsErrors);
      break;
    }
    default:
      break;
  }

  return errors;
};

type FormUpdater = (updater: (prev: WorkflowNodeData) => WorkflowNodeData) => void;

const renderStartForm = (
  data: StartNodeData,
  update: FormUpdater,
  errors: ValidationErrors
): JSX.Element => {
  const metadataEntries = Object.entries(data.metadata);

  const handleMetadataValueChange = (key: string, value: string) => {
    update((prev) => {
      if (prev.type !== WorkflowNodeType.Start) {
        return prev;
      }
      return {
        ...prev,
        metadata: {
          ...prev.metadata,
          [key]: value,
        },
      };
    });
  };

  const handleMetadataKeyChange = (currentKey: string, nextKeyRaw: string) => {
    const nextKey = nextKeyRaw.trim() || currentKey;
    update((prev) => {
      if (prev.type !== WorkflowNodeType.Start) {
        return prev;
      }
      if (nextKey === currentKey) {
        return prev;
      }
      const { metadata } = prev;
      const { [currentKey]: value, ...rest } = metadata;
      const uniqueKey = Object.prototype.hasOwnProperty.call(rest, nextKey)
        ? createUniqueKey(nextKey, rest)
        : nextKey;
      return {
        ...prev,
        metadata: {
          ...rest,
          [uniqueKey]: value ?? "",
        },
      };
    });
  };

  const handleMetadataDelete = (key: string) => {
    update((prev) => {
      if (prev.type !== WorkflowNodeType.Start) {
        return prev;
      }
      const { [key]: _removed, ...rest } = prev.metadata;
      return {
        ...prev,
        metadata: rest,
      };
    });
  };

  const handleAddMetadata = () => {
    update((prev) => {
      if (prev.type !== WorkflowNodeType.Start) {
        return prev;
      }
      const key = createUniqueKey("metadata", prev.metadata);
      return {
        ...prev,
        metadata: {
          ...prev.metadata,
          [key]: "",
        },
      };
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <section className={SECTION_CLASS}>
        <label className={LABEL_CLASS} htmlFor="start-title">
          Start Title
        </label>
        <input
          id="start-title"
          type="text"
          className={INPUT_CLASS}
          value={data.title}
          onChange={(event) => {
            const value = event.target.value;
            update((prev) =>
              prev.type === WorkflowNodeType.Start
                ? {
                    ...prev,
                    title: value,
                  }
                : prev
            );
          }}
        />
        {errors.title ? <p className="text-xs text-red-500">{errors.title}</p> : null}
      </section>

      <section className={SECTION_CLASS}>
        <div className="flex items-center justify-between">
          <h3 className={SECTION_HEADER_CLASS}>Metadata</h3>
          <button
            type="button"
            onClick={handleAddMetadata}
            className="rounded border border-dashed border-gray-300 px-2 py-1 text-xs font-medium text-gray-600 hover:border-indigo-400 hover:text-indigo-600 dark:border-gray-600 dark:text-gray-300"
          >
            Add Metadata Field
          </button>
        </div>
        {metadataEntries.length === 0 ? (
          <p className="text-xs text-gray-500 dark:text-gray-400">No metadata fields configured.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {metadataEntries.map(([key, value]) => (
              <div key={key} className="flex flex-col gap-2 rounded border border-gray-200 p-3 dark:border-gray-700">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    className={`${INPUT_CLASS} flex-1`}
                    value={key}
                    onChange={(event) => handleMetadataKeyChange(key, event.target.value)}
                    placeholder="Key"
                  />
                  <button
                    type="button"
                    onClick={() => handleMetadataDelete(key)}
                    className="text-xs font-medium text-red-500 hover:text-red-600"
                  >
                    Remove
                  </button>
                </div>
                <input
                  type="text"
                  className={INPUT_CLASS}
                  value={value}
                  onChange={(event) => handleMetadataValueChange(key, event.target.value)}
                  placeholder="Value"
                />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

const renderTaskForm = (
  data: TaskNodeData,
  update: FormUpdater,
  errors: ValidationErrors
): JSX.Element => {
  const customFieldEntries = Object.entries(data.customFields);

  const handleCustomFieldValueChange = (key: string, value: string) => {
    update((prev) => {
      if (prev.type !== WorkflowNodeType.Task) {
        return prev;
      }
      return {
        ...prev,
        customFields: {
          ...prev.customFields,
          [key]: value,
        },
      };
    });
  };

  const handleCustomFieldKeyChange = (currentKey: string, nextKeyRaw: string) => {
    const nextKey = nextKeyRaw.trim() || currentKey;
    update((prev) => {
      if (prev.type !== WorkflowNodeType.Task) {
        return prev;
      }
      if (nextKey === currentKey) {
        return prev;
      }
      const { customFields } = prev;
      const { [currentKey]: value, ...rest } = customFields;
      const uniqueKey = Object.prototype.hasOwnProperty.call(rest, nextKey)
        ? createUniqueKey(nextKey, rest)
        : nextKey;
      return {
        ...prev,
        customFields: {
          ...rest,
          [uniqueKey]: value ?? "",
        },
      };
    });
  };

  const handleCustomFieldDelete = (key: string) => {
    update((prev) => {
      if (prev.type !== WorkflowNodeType.Task) {
        return prev;
      }
      const { [key]: _removed, ...rest } = prev.customFields;
      return {
        ...prev,
        customFields: rest,
      };
    });
  };

  const handleAddCustomField = () => {
    update((prev) => {
      if (prev.type !== WorkflowNodeType.Task) {
        return prev;
      }
      const key = createUniqueKey("field", prev.customFields);
      return {
        ...prev,
        customFields: {
          ...prev.customFields,
          [key]: "",
        },
      };
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <section className={SECTION_CLASS}>
        <label className={LABEL_CLASS} htmlFor="task-title">
          Task Title
        </label>
        <input
          id="task-title"
          type="text"
          className={INPUT_CLASS}
          value={data.title}
          onChange={(event) => {
            const value = event.target.value;
            update((prev) =>
              prev.type === WorkflowNodeType.Task
                ? {
                    ...prev,
                    title: value,
                  }
                : prev
            );
          }}
        />
        {errors.title ? <p className="text-xs text-red-500">{errors.title}</p> : null}
      </section>

      <section className={SECTION_CLASS}>
        <label className={LABEL_CLASS} htmlFor="task-description">
          Description
        </label>
        <textarea
          id="task-description"
          className={`${INPUT_CLASS} min-h-[72px]`}
          value={data.description ?? ""}
          onChange={(event) => {
            const value = event.target.value;
            update((prev) =>
              prev.type === WorkflowNodeType.Task
                ? {
                    ...prev,
                    description: value,
                  }
                : prev
            );
          }}
        />
      </section>

      <section className="grid grid-cols-1 gap-3">
        <div className={SECTION_CLASS}>
          <label className={LABEL_CLASS} htmlFor="task-assignee">
            Assignee
          </label>
          <input
            id="task-assignee"
            type="text"
            className={INPUT_CLASS}
            value={data.assignee ?? ""}
            onChange={(event) => {
              const value = event.target.value;
              update((prev) =>
                prev.type === WorkflowNodeType.Task
                  ? {
                      ...prev,
                      assignee: value,
                    }
                  : prev
              );
            }}
          />
        </div>
        <div className={SECTION_CLASS}>
          <label className={LABEL_CLASS} htmlFor="task-due-date">
            Due Date
          </label>
          <input
            id="task-due-date"
            type="date"
            className={INPUT_CLASS}
            value={data.dueDate ?? ""}
            onChange={(event) => {
              const value = event.target.value;
              update((prev) =>
                prev.type === WorkflowNodeType.Task
                  ? {
                      ...prev,
                      dueDate: value,
                    }
                  : prev
              );
            }}
          />
        </div>
      </section>

      <section className={SECTION_CLASS}>
        <div className="flex items-center justify-between">
          <h3 className={SECTION_HEADER_CLASS}>Custom Fields</h3>
          <button
            type="button"
            onClick={handleAddCustomField}
            className="rounded border border-dashed border-gray-300 px-2 py-1 text-xs font-medium text-gray-600 hover:border-indigo-400 hover:text-indigo-600 dark:border-gray-600 dark:text-gray-300"
          >
            Add Field
          </button>
        </div>
        {customFieldEntries.length === 0 ? (
          <p className="text-xs text-gray-500 dark:text-gray-400">No custom fields configured.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {customFieldEntries.map(([key, value]) => (
              <div key={key} className="flex flex-col gap-2 rounded border border-gray-200 p-3 dark:border-gray-700">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    className={`${INPUT_CLASS} flex-1`}
                    value={key}
                    onChange={(event) => handleCustomFieldKeyChange(key, event.target.value)}
                    placeholder="Field key"
                  />
                  <button
                    type="button"
                    onClick={() => handleCustomFieldDelete(key)}
                    className="text-xs font-medium text-red-500 hover:text-red-600"
                  >
                    Remove
                  </button>
                </div>
                <input
                  type="text"
                  className={INPUT_CLASS}
                  value={value}
                  onChange={(event) => handleCustomFieldValueChange(key, event.target.value)}
                  placeholder="Value"
                />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

const renderApprovalForm = (
  data: ApprovalNodeData,
  update: FormUpdater,
  errors: ValidationErrors
): JSX.Element => (
  <div className="flex flex-col gap-4">
    <section className={SECTION_CLASS}>
      <label className={LABEL_CLASS} htmlFor="approval-title">
        Approval Title
      </label>
      <input
        id="approval-title"
        type="text"
        className={INPUT_CLASS}
        value={data.title}
        onChange={(event) => {
          const value = event.target.value;
          update((prev) =>
            prev.type === WorkflowNodeType.Approval
              ? {
                  ...prev,
                  title: value,
                }
              : prev
          );
        }}
      />
      {errors.title ? <p className="text-xs text-red-500">{errors.title}</p> : null}
    </section>
    <section className={SECTION_CLASS}>
      <label className={SECTION_HEADER_CLASS} htmlFor="approval-role">
        Approver Role
      </label>
      <select
        id="approval-role"
        className={INPUT_CLASS}
        value={data.approverRole}
        onChange={(event) => {
          const value = event.target.value as ApprovalNodeData["approverRole"];
          update((prev) =>
            prev.type === WorkflowNodeType.Approval
              ? {
                  ...prev,
                  approverRole: value,
                }
              : prev
          );
        }}
      >
        <option value="Manager">Manager</option>
        <option value="HRBP">HR Business Partner</option>
        <option value="Director">Director</option>
      </select>
    </section>
    <section className={SECTION_CLASS}>
      <label className={LABEL_CLASS} htmlFor="approval-threshold">
        Auto-Approve Threshold (hours)
      </label>
      <input
        id="approval-threshold"
        type="number"
        className={INPUT_CLASS}
        value={data.autoApproveThreshold ?? ""}
        onChange={(event) => {
          const value = event.target.value;
          const parsed = value === "" ? undefined : Number(value);
          update((prev) =>
            prev.type === WorkflowNodeType.Approval
              ? {
                  ...prev,
                  autoApproveThreshold: Number.isNaN(parsed) ? prev.autoApproveThreshold : parsed,
                }
              : prev
          );
        }}
      />
    </section>
  </div>
);

const renderAutomationForm = (
  data: AutomationNodeData,
  update: FormUpdater,
  errors: ValidationErrors,
  automationOptions: AutomationAction[]
): JSX.Element => {
  const selectedAutomation = automationOptions.find((option) => option.id === data.actionId);
  const params = selectedAutomation?.params ?? Object.keys(data.params);

  return (
    <div className="flex flex-col gap-4">
      <section className={SECTION_CLASS}>
        <label className={LABEL_CLASS} htmlFor="automation-title">
          Automation Title
        </label>
        <input
          id="automation-title"
          type="text"
          className={INPUT_CLASS}
          value={data.title}
          onChange={(event) => {
            const value = event.target.value;
            update((prev) =>
              prev.type === WorkflowNodeType.Automation
                ? {
                    ...prev,
                    title: value,
                  }
                : prev
            );
          }}
        />
      </section>

      <section className={SECTION_CLASS}>
        <label className={SECTION_HEADER_CLASS} htmlFor="automation-action">
          Automation Action
        </label>
        <select
          id="automation-action"
          className={INPUT_CLASS}
          value={data.actionId}
          onChange={(event) => {
            const value = event.target.value;
            update((prev) => {
              if (prev.type !== WorkflowNodeType.Automation) {
                return prev;
              }
              const option = automationOptions.find((item) => item.id === value);
              const paramNames = option?.params ?? [];
              const nextParams = paramNames.reduce<Record<string, string>>((acc, param) => {
                acc[param] = "";
                return acc;
              }, {});
              return {
                ...prev,
                actionId: value,
                params: nextParams,
              };
            });
          }}
        >
          <option value="">Select an action</option>
          {automationOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
        {errors.actionId ? <p className="text-xs text-red-500">{errors.actionId}</p> : null}
      </section>

      {params.length > 0 ? (
        <section className={SECTION_CLASS}>
          <h3 className={SECTION_HEADER_CLASS}>Parameters</h3>
          <div className="flex flex-col gap-3">
            {params.map((param) => (
              <div key={param} className="flex flex-col gap-1">
                <label className={LABEL_CLASS} htmlFor={`automation-param-${param}`}>
                  {param}
                </label>
                <input
                  id={`automation-param-${param}`}
                  type="text"
                  className={INPUT_CLASS}
                  value={data.params[param] ?? ""}
                  onChange={(event) => {
                    const value = event.target.value;
                    update((prev) =>
                      prev.type === WorkflowNodeType.Automation
                        ? {
                            ...prev,
                            params: {
                              ...prev.params,
                              [param]: value,
                            },
                          }
                        : prev
                    );
                  }}
                />
                {errors[`params.${param}`] ? (
                  <p className="text-xs text-red-500">{errors[`params.${param}`]}</p>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : data.actionId ? (
        <p className="text-xs text-gray-500 dark:text-gray-400">This automation does not require parameters.</p>
      ) : null}
    </div>
  );
};

const renderEndForm = (
  data: EndNodeData,
  update: FormUpdater,
  errors: ValidationErrors
): JSX.Element => (
  <div className="flex flex-col gap-4">
    <section className={SECTION_CLASS}>
      <label className={LABEL_CLASS} htmlFor="end-message">
        End Message
      </label>
      <input
        id="end-message"
        type="text"
        className={INPUT_CLASS}
        value={data.endMessage ?? ""}
        onChange={(event) => {
          const value = event.target.value;
          update((prev) =>
            prev.type === WorkflowNodeType.End
              ? {
                  ...prev,
                  endMessage: value,
                }
              : prev
          );
        }}
      />
      {errors.endMessage ? <p className="text-xs text-red-500">{errors.endMessage}</p> : null}
    </section>
    <section className="flex items-center gap-2">
      <input
        id="end-summary-flag"
        type="checkbox"
        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 dark:border-gray-600"
        checked={data.summaryFlag}
        onChange={(event) => {
          const checked = event.target.checked;
          update((prev) =>
            prev.type === WorkflowNodeType.End
              ? {
                  ...prev,
                  summaryFlag: checked,
                }
              : prev
          );
        }}
      />
      <label className="text-sm text-gray-700 dark:text-gray-200" htmlFor="end-summary-flag">
        Include in workflow summary
      </label>
    </section>
  </div>
);

const renderFormForNodeType = (
  data: WorkflowNodeData,
  update: FormUpdater,
  errors: ValidationErrors,
  automationOptions: AutomationAction[]
): JSX.Element => {
  switch (data.type) {
    case WorkflowNodeType.Start:
      return renderStartForm(data, update, errors);
    case WorkflowNodeType.Task:
      return renderTaskForm(data, update, errors);
    case WorkflowNodeType.Approval:
      return renderApprovalForm(data, update, errors);
    case WorkflowNodeType.Automation:
      return renderAutomationForm(data, update, errors, automationOptions);
    case WorkflowNodeType.End:
      return renderEndForm(data, update, errors);
    default:
      return <p className="text-sm text-gray-500 dark:text-gray-400">Unsupported node type.</p>;
  }
};

const NodeConfigPanel: FC = () => {
  const { nodes, selectedNodeId, updateNodeData, setInvalidNodes } = useFlowState();
  const [formState, setFormState] = useState<WorkflowNodeData | null>(null);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [automationOptions, setAutomationOptions] = useState<AutomationAction[]>([]);
  const [isSuggesting, setIsSuggesting] = useState(false);

  const selectedNode = useMemo(
    () => nodes.find((node) => node.id === selectedNodeId),
    [nodes, selectedNodeId]
  );

  useEffect(() => {
    let isMounted = true;
    getAutomations()
      .then((options) => {
        if (isMounted) {
          setAutomationOptions(options);
        }
      })
      .catch((error) => {
        console.error("Failed to load automations", error);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedNode) {
      setFormState(null);
      setErrors({});
      return;
    }

    const cloned = cloneNodeData(selectedNode.data);
    setFormState(cloned);
    setErrors(validateForm(cloned));
  }, [selectedNode]);

  useEffect(() => {
    if (!formState || formState.type !== WorkflowNodeType.Automation) {
      return;
    }

    if (!formState.actionId) {
      if (Object.keys(formState.params).length === 0) {
        return;
      }
      setFormState((prev) => {
        if (!prev || prev.type !== WorkflowNodeType.Automation) {
          return prev;
        }
        const next = { ...prev, params: {} };
        setErrors(validateForm(next));
        return next;
      });
      return;
    }

    const option = automationOptions.find((item) => item.id === formState.actionId);
    if (!option) {
      return;
    }

    const requiredParams = option.params;
    const currentKeys = Object.keys(formState.params);
    const needsUpdate =
      requiredParams.length !== currentKeys.length ||
      requiredParams.some((param) => !currentKeys.includes(param));

    if (!needsUpdate) {
      return;
    }

    const nextParams = requiredParams.reduce<Record<string, string>>((acc, param) => {
      acc[param] = formState.params[param] ?? "";
      return acc;
    }, {});

    setFormState((prev) => {
      if (!prev || prev.type !== WorkflowNodeType.Automation) {
        return prev;
      }
      const next = { ...prev, params: nextParams };
      setErrors(validateForm(next));
      return next;
    });
  }, [automationOptions, formState]);

  const applyFormUpdate = useCallback<FormUpdater>(
    (updater) => {
      setInvalidNodes([]);
      setFormState((current) => {
        if (!current) {
          return current;
        }
        const next = updater(current);
        setErrors(validateForm(next));
        return next;
      });
    },
    [setInvalidNodes]
  );

  const handleSave = useCallback(() => {
    if (!selectedNodeId || !formState) {
      return;
    }
    const nextErrors = validateForm(formState);
    setErrors(nextErrors);
    const hasErrors = Object.values(nextErrors).some(Boolean);
    if (hasErrors) {
      return;
    }
    const payload = cloneNodeData(formState);
    updateNodeData(selectedNodeId, () => payload);
    setInvalidNodes([]);
  }, [formState, selectedNodeId, updateNodeData, setInvalidNodes]);

  const hasErrors = useMemo(() => Object.values(errors).some(Boolean), [errors]);

  const handleSuggestValues = useCallback(async () => {
    if (!formState) {
      return;
    }

    setIsSuggesting(true);
    try {
      const typedCurrent = formState as NodeDataFor<typeof formState.type>;
      const suggestions = await suggestValues(formState.type, typedCurrent);
      applyFormUpdate((prev) => mergeNodeData(prev, suggestions));
    } catch (error) {
      console.error("Failed to fetch AI suggestions", error);
    } finally {
      setIsSuggesting(false);
    }
  }, [formState, applyFormUpdate]);

  if (!selectedNode || !formState) {
    return (
      <aside className="flex h-full w-80 shrink-0 flex-col border-l border-slate-200 bg-white p-6 text-sm text-gray-500 transition-colors dark:border-slate-700 dark:bg-gray-900 dark:text-gray-300">
        <p>Select a node to configure its properties.</p>
      </aside>
    );
  }

  const panelTitle = PANEL_TITLES[selectedNode.data.type];
  const nodeTitle = formState.title || selectedNode.data.title;

  return (
    <aside className="flex h-full w-80 shrink-0 flex-col border-l border-slate-200 bg-white transition-colors dark:border-slate-700 dark:bg-gray-900">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-4 dark:border-slate-700 dark:bg-gray-900">
        <div className="flex flex-col">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{panelTitle}</h2>
          <span className="text-xs text-gray-500 dark:text-gray-400">{nodeTitle}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSuggestValues}
            disabled={isSuggesting}
            className="px-2 py-1 text-xs font-semibold text-white rounded bg-purple-600 hover:bg-purple-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSuggesting ? "Suggesting..." : "Suggest Values"}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={hasErrors}
            className="rounded bg-indigo-600 px-3 py-1 text-xs font-semibold text-white shadow hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Save
          </button>
        </div>
      </header>
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="flex flex-col gap-5">
          {renderFormForNodeType(formState, applyFormUpdate, errors, automationOptions)}
        </div>
      </div>
    </aside>
  );
};

export default NodeConfigPanel;

function mergeNodeData<T extends WorkflowNodeData>(
  current: T,
  suggestions: Partial<T>
): T {
  switch (current.type) {
    case WorkflowNodeType.Start: {
      const suggestion = suggestions as Partial<NodeDataFor<WorkflowNodeType.Start>>;
      return {
        ...current,
        title: current.title || suggestion.title || current.title,
        metadata: {
          ...(suggestion.metadata ?? {}),
          ...(current.metadata ?? {}),
        },
      };
    }
    case WorkflowNodeType.Task: {
      const suggestion = suggestions as Partial<NodeDataFor<WorkflowNodeType.Task>>;
      return {
        ...current,
        title: current.title || suggestion.title || current.title,
        assignee: current.assignee || suggestion.assignee,
        dueDate: current.dueDate || suggestion.dueDate,
        description: current.description || suggestion.description,
        customFields: {
          ...(suggestion.customFields ?? {}),
          ...(current.customFields ?? {}),
        },
      };
    }
    case WorkflowNodeType.Approval: {
      const suggestion = suggestions as Partial<NodeDataFor<WorkflowNodeType.Approval>>;
      return {
        ...current,
        title: current.title || suggestion.title || current.title,
        approverRole: current.approverRole || suggestion.approverRole || current.approverRole,
        autoApproveThreshold:
          current.autoApproveThreshold ?? suggestion.autoApproveThreshold ?? current.autoApproveThreshold,
      };
    }
    case WorkflowNodeType.Automation: {
      const suggestion = suggestions as Partial<NodeDataFor<WorkflowNodeType.Automation>>;
      return {
        ...current,
        title: current.title || suggestion.title || current.title,
        actionId: current.actionId || suggestion.actionId || current.actionId,
        params: {
          ...(suggestion.params ?? {}),
          ...(current.params ?? {}),
        },
      };
    }
    case WorkflowNodeType.End: {
      const suggestion = suggestions as Partial<NodeDataFor<WorkflowNodeType.End>>;
      return {
        ...current,
        endMessage: current.endMessage || suggestion.endMessage || current.endMessage,
        summaryFlag: suggestion.summaryFlag ?? current.summaryFlag,
      };
    }
    default:
      return current;
  }
}
