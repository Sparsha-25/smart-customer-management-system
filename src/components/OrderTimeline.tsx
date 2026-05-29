import React from 'react';
import { motion } from 'motion/react';
import { Clock, Settings, Truck, CheckCircle, ChevronDown, ChevronUp, AlertCircle, ArrowRight } from 'lucide-react';
import { Order } from '../types';

interface OrderTimelineProps {
  order: Order;
  isOpen: boolean;
  onToggle: () => void;
}

const STEPS = [
  {
    key: 'pending' as const,
    label: 'Pending',
    description: 'Order received & waiting for invoice clearance',
    icon: Clock,
    activeColor: 'text-yellow-400 bg-yellow-400/10 border-yellow-500/30',
    completedColor: 'text-yellow-500 bg-yellow-500/10 border-yellow-600/30',
    lineColor: 'bg-yellow-500/30'
  },
  {
    key: 'processing' as const,
    label: 'Processing',
    description: 'Payment cleared & preparing dispatch in database inventory',
    icon: Settings,
    activeColor: 'text-blue-400 bg-blue-400/10 border-blue-500/30',
    completedColor: 'text-blue-500 bg-blue-500/10 border-blue-600/30',
    lineColor: 'bg-blue-500/30'
  },
  {
    key: 'shipped' as const,
    label: 'Shipped',
    description: 'Package handed over to delivery courier & tracking set',
    icon: Truck,
    activeColor: 'text-purple-400 bg-purple-400/10 border-purple-500/30',
    completedColor: 'text-purple-500 bg-purple-500/10 border-purple-600/30',
    lineColor: 'bg-purple-500/30'
  },
  {
    key: 'delivered' as const,
    label: 'Delivered',
    description: 'Successfully received & logged into client repositories',
    icon: CheckCircle,
    activeColor: 'text-emerald-400 bg-emerald-400/10 border-emerald-500/30',
    completedColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-600/30',
    lineColor: 'bg-emerald-500/30'
  }
];

export function OrderTimeline({ order, isOpen, onToggle }: OrderTimelineProps) {
  const currentStatus = order.deliveryStatus || 'pending';
  const statusIndex = STEPS.findIndex(s => s.key === currentStatus);

  // Determine progress percentage for the bar
  const progressPercent = (statusIndex / (STEPS.length - 1)) * 100;

  return (
    <div className="border border-slate-800/60 bg-[#0d1117] rounded-lg overflow-hidden transition-all duration-300 mt-2">
      {/* Header section toggle click */}
      <button 
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className="w-full flex items-center justify-between p-3.5 hover:bg-slate-800/20 text-left transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-2.5 w-2.5">
            {currentStatus !== 'delivered' && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
            )}
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
              currentStatus === 'delivered' ? 'bg-emerald-500' :
              currentStatus === 'shipped' ? 'bg-purple-500' :
              currentStatus === 'processing' ? 'bg-blue-500' : 'bg-yellow-500'
            }`}></span>
          </div>
          <div>
            <span className="text-[11px] font-mono text-slate-400 block uppercase tracking-wider">
              Logistics Trace Status
            </span>
            <span className="text-xs font-bold text-white capitalize flex items-center gap-1.5 mt-0.5">
              Current: {currentStatus} 
              <ArrowRight className="w-3 h-3 text-slate-600" /> 
              <span className="text-[10px] text-slate-500 font-mono font-normal normal-case">
                {STEPS[statusIndex]?.description || ''}
              </span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-slate-500 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">
            Steps: {statusIndex + 1}/{STEPS.length}
          </span>
          {isOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </div>
      </button>

      {/* Collapsible Timeline Content wrapper */}
      {isOpen && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className="border-t border-slate-800/50 p-5 bg-[#0b0e14]/50"
          onClick={(e) => e.stopPropagation()} // prevent row toggle triggers
        >
          {/* Main Horizontal Timeline for wider screens */}
          <div className="hidden md:block relative my-6">
            {/* Background Line Connector Track */}
            <div className="absolute top-5 left-10 right-10 h-1 bg-slate-850 rounded" />

            {/* Animated Solid Connector Line */}
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `calc(${progressPercent}% - 20px)` }}
              transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
              className="absolute top-5 left-10 h-1 bg-gradient-to-r from-yellow-500 via-blue-500 to-purple-500 rounded"
              style={{
                maxWidth: 'calc(100% - 20px)',
                background: currentStatus === 'delivered' 
                  ? 'linear-gradient(90deg, #eab308 0%, #3b82f6 33%, #a855f7 66%, #10b981 100%)'
                  : currentStatus === 'shipped' 
                  ? 'linear-gradient(90deg, #eab308 0%, #3b82f6 50%, #a855f7 100%)'
                  : currentStatus === 'processing'
                  ? 'linear-gradient(90deg, #eab308 0%, #3b82f6 100%)'
                  : '#eab308'
              }}
            />

            {/* Steps Container */}
            <div className="relative flex justify-between">
              {STEPS.map((step, idx) => {
                const isCompleted = idx < statusIndex;
                const isActive = idx === statusIndex;
                const isUpcoming = idx > statusIndex;
                const IconComponent = step.icon;

                return (
                  <div key={step.key} className="flex flex-col items-center w-40 text-center relative z-10">
                    {/* Circle Node Indicator */}
                    <div className={`w-11 h-11 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                      isCompleted 
                        ? 'bg-slate-900 border-emerald-500 text-emerald-400' 
                        : isActive 
                        ? `${step.activeColor} border-2 ring-4 ring-blue-500/10 scale-110 shadow-lg shadow-blue-900/10` 
                        : 'bg-slate-950 border-slate-800 text-slate-600'
                    }`}>
                      {isCompleted ? (
                        <span className="text-emerald-400 font-black text-sm">✓</span>
                      ) : (
                        <IconComponent className={`w-4 h-4 ${isActive ? 'animate-pulse' : ''}`} />
                      )}
                    </div>

                    {/* Step Title Label */}
                    <span className={`text-[11px] font-bold mt-2.5 tracking-wide uppercase transition-colors ${
                      isActive ? 'text-white font-black' : isCompleted ? 'text-slate-300' : 'text-slate-600'
                    }`}>
                      {step.label}
                    </span>

                    {/* Step Brief Description text */}
                    <p className={`text-[10px] mt-1 px-2 leading-relaxed transition-colors ${
                      isActive ? 'text-slate-400 font-medium' : isCompleted ? 'text-slate-500' : 'text-slate-700'
                    }`}>
                      {step.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Vertical Timeline Stack for smaller screens (mobile responsive fallback) */}
          <div className="md:hidden space-y-4 my-2">
            {STEPS.map((step, idx) => {
              const isCompleted = idx < statusIndex;
              const isActive = idx === statusIndex;
              const isUpcoming = idx > statusIndex;
              const IconComponent = step.icon;

              return (
                <div key={step.key} className="flex items-start gap-3 relative">
                  {/* Left node with connector dot/line */}
                  <div className="flex flex-col items-center h-full">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                      isCompleted 
                        ? 'bg-slate-900 border-emerald-500 text-emerald-400' 
                        : isActive 
                        ? `${step.activeColor} ring-2 ring-blue-500/10 scale-105` 
                        : 'bg-slate-950 border-slate-800 text-slate-600'
                    }`}>
                      {isCompleted ? (
                        <span className="text-emerald-400 font-bold text-xs">✓</span>
                      ) : (
                        <IconComponent className="w-3.5 h-3.5" />
                      )}
                    </div>
                    {idx < STEPS.length - 1 && (
                      <div className={`w-0.5 h-10 mt-1 ${isCompleted ? 'bg-emerald-500/40' : 'bg-slate-800'}`} />
                    )}
                  </div>

                  {/* Text descriptions */}
                  <div className="pt-0.5 pb-2">
                    <span className={`text-xs font-extrabold tracking-wide uppercase block ${
                      isActive ? 'text-white' : isCompleted ? 'text-slate-300' : 'text-slate-600'
                    }`}>
                      {step.label} {isActive && <span className="text-[10px] text-blue-400 font-mono font-normal ml-1.5">(Current)</span>}
                    </span>
                    <p className={`text-[10px] mt-0.5 leading-snug ${
                      isActive ? 'text-slate-400' : isCompleted ? 'text-slate-500' : 'text-slate-700'
                    }`}>
                      {step.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Prompt banner for operational instructions */}
          <div className="mt-4 pt-4 border-t border-slate-850 flex items-center gap-2 text-[10px] text-slate-500 font-mono bg-slate-900/30 p-2.5 rounded-lg border border-slate-850/50">
            <AlertCircle className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span>
              Invoice details and physical delivery pipelines sync securely status updates automatically from operational CRM logs.
            </span>
          </div>
        </motion.div>
      )}
    </div>
  );
}
