'use client';

import { McpTool } from '@/types/mcp';
import { ChevronDown, Wrench } from 'lucide-react';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface McpToolsProps {
  tools?: McpTool[];
}
export default function McpTools({ tools }: McpToolsProps) {
  const [expandedTools, setExpandedTools] = useState<Set<string>>(
    new Set(tools?.map(tool => tool.name) || [])
  );
  const easing = [0.16, 1, 0.3, 1] as const;

  const toggleTool = (toolName: string) => {
    const newExpanded = new Set(expandedTools);
    if (newExpanded.has(toolName)) {
      newExpanded.delete(toolName);
    } else {
      newExpanded.add(toolName);
    }
    setExpandedTools(newExpanded);
  };

  return (
    <div className="border border-slate-700 rounded-lg py-4 px-6">
      <div className="flex items-center gap-2 mb-3">
        <h2 className="text-2xl font-semibold">工具</h2>
        <span className="h-5 text-xs bg-slate-800 px-2 rounded text-slate-100 content-center">
          {tools?.length || 0}个工具
        </span>
      </div>
      <div className="space-y-3">
        {tools?.map(tool => {
          const isExpanded = expandedTools.has(tool.name);
          return (
            <div key={tool.id} className="rounded-lg bg-slate-900">
              <div
                className="flex items-center justify-between p-4 cursor-pointer"
                onClick={() => toggleTool(tool.name)}
              >
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 bg-purple-600 rounded flex items-center justify-center">
                    <Wrench className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-normal">{tool.name}</h3>
                    <p className="text-sm text-slate-400">{tool.intro}</p>
                  </div>
                </div>
                <div className="flex items-center">
                  <motion.div
                    animate={{ rotate: isExpanded ? 0 : -90 }}
                    transition={{ duration: 0.35, ease: easing }}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </motion.div>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    key="content"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.45, ease: easing }}
                    style={{ overflow: 'hidden' }}
                  >
                    <div className="pl-4 pb-4 ml-12 mr-4">
                      <h4 className="text-sm font-medium text-slate-300 mb-2">参数</h4>
                      {tool.properties.length > 0 ? (
                        <div className="space-y-2">
                          {tool.properties.map(prop => (
                            <div
                              key={prop.id}
                              className="rounded-lg px-4 py-2"
                              style={{ backgroundColor: '#1e293b' }}
                            >
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-medium text-sm">{prop.field_label}</span>
                                <span className="text-xs bg-slate-600 px-2 py-1 rounded">
                                  {prop.variable_type}
                                </span>
                                {prop.required && (
                                  <span className="text-xs bg-red-600 px-2 py-1 rounded">必填</span>
                                )}
                              </div>
                              <p className="text-xs text-slate-400">{prop.variable_desc}</p>
                              <p className="text-xs text-slate-500 mt-1 font-mono">
                                {prop.variable_name}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-slate-400">无参数</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}
