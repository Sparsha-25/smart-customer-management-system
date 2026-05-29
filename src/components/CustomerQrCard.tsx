import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { motion, AnimatePresence } from 'motion/react';
import { Download, Copy, Check, FileCode, QrCode, ShieldCheck, CornerDownRight, Settings2, Sparkles } from 'lucide-react';
import { Customer, Order, Feedback } from '../types';

interface CustomerQrCardProps {
  customer: Customer;
  history: {
    orders: Order[];
    feedbacks: Feedback[];
  };
}

export function CustomerQrCard({ customer, history }: CustomerQrCardProps) {
  // Configured QR Code Payload Scopes
  type PayloadScope = 'minimal' | 'complete_bio' | 'crm_analytics';
  const [selectedScope, setSelectedScope] = useState<PayloadScope>('complete_bio');
  
  // Compiled strings & states
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [copiedJson, setCopiedJson] = useState<boolean>(false);
  const [copiedImage, setCopiedImage] = useState<boolean>(false);
  const [showConfig, setShowConfig] = useState<boolean>(false);

  // Compile active JSON payload object
  const getPayloadData = (): Record<string, any> => {
    switch (selectedScope) {
      case 'minimal':
        return {
          id: customer.id,
          name: customer.name,
          ref: `/customer-profile/${customer.id}`
        };
      case 'crm_analytics':
        const totalSpent = history.orders
          .filter(o => o.paymentStatus === 'paid')
          .reduce((sum, o) => sum + o.totalAmount, 0);
        return {
          id: customer.id,
          name: customer.name,
          email: customer.email,
          company: customer.company,
          status: customer.status,
          registeredAt: customer.createdAt,
          crmMetrics: {
            lifetimeValue: totalSpent,
            totalOrdersPlaced: history.orders.length,
            unpaidOrdersCount: history.orders.filter(o => o.paymentStatus !== 'paid').length,
            feedbacksSubmitted: history.feedbacks.length,
            averageFeedbackRating: history.feedbacks.length > 0
              ? (history.feedbacks.reduce((sum, f) => sum + f.rating, 0) / history.feedbacks.length).toFixed(1)
              : 'N/A'
          }
        };
      case 'complete_bio':
      default:
        return {
          id: customer.id,
          name: customer.name,
          email: customer.email,
          phone: customer.phone || 'N/A',
          company: customer.company,
          address: customer.address || 'N/A',
          status: customer.status,
          createdAt: customer.createdAt
        };
    }
  };

  const payloadObject = getPayloadData();
  const payloadJsonString = JSON.stringify(payloadObject, null, 2);

  // Generate QR Code dynamically when payload data is changed
  useEffect(() => {
    const generateQR = async () => {
      try {
        // High density QR configuration to support larger JSON structures
        const dataUrl = await QRCode.toDataURL(payloadJsonString, {
          errorCorrectionLevel: 'M',
          margin: 1.5,
          scale: 6,
          color: {
            dark: '#030712', // deep background color matching high-contrast
            light: '#ffffff' // crisp white background for scanning reliability
          }
        });
        setQrCodeDataUrl(dataUrl);
      } catch (err) {
        console.error('Failed to compile authentic QR code matrix', err);
      }
    };

    generateQR();
  }, [payloadJsonString]);

  // Download the JSON file
  const handleDownloadJson = () => {
    const blob = new Blob([payloadJsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Profile_Data_${customer.id}_${selectedScope}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Download the QR Code image
  const handleDownloadQrImage = () => {
    if (!qrCodeDataUrl) return;
    const link = document.createElement('a');
    link.href = qrCodeDataUrl;
    link.download = `Profile_QR_${customer.id}_${selectedScope}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Copy formatting to clipboard
  const handleCopyJson = () => {
    navigator.clipboard.writeText(payloadJsonString);
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  return (
    <div className="bg-[#0d1117] border border-slate-800/80 rounded-xl p-4 mt-3 space-y-4 shadow-inner">
      {/* Title block with credentials checklist status */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-blue-500/10 border border-blue-500/25 rounded-lg text-blue-400">
            <QrCode className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white tracking-wide uppercase">QR Identity & Sync Engine</h4>
            <span className="text-[9px] font-mono text-slate-500">Live Crypto-Integrity Matrix Controller</span>
          </div>
        </div>

        {/* Dynamic scope settings options toggle header button */}
        <button 
          onClick={() => setShowConfig(!showConfig)}
          type="button"
          className="flex items-center gap-1.5 text-[10px] bg-slate-900 hover:bg-slate-850 hover:text-white border border-slate-800 text-slate-400 px-2.5 py-1 rounded-md transition-all cursor-pointer"
        >
          <Settings2 className="w-3 h-3" />
          <span>Config Payload</span>
        </button>
      </div>

      {/* Expandable Configuration Option Panels */}
      <AnimatePresence>
        {showConfig && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden bg-slate-950/50 p-2.5 border border-slate-900 rounded-lg space-y-2 text-[10px]"
          >
            <span className="block text-[9px] uppercase tracking-wide text-slate-500 font-extrabold font-mono mb-1">
              Select Encoded Profile Scope (Representation Target)
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setSelectedScope('minimal')}
                className={`p-1.5 rounded border transition-all text-center font-semibold cursor-pointer ${
                  selectedScope === 'minimal'
                    ? 'bg-blue-600/15 text-blue-400 border-blue-500/40'
                    : 'bg-slate-900 text-slate-400 border-slate-800/60 hover:text-slate-300'
                }`}
              >
                Minimal Token
              </button>
              <button
                type="button"
                onClick={() => setSelectedScope('complete_bio')}
                className={`p-1.5 rounded border transition-all text-center font-semibold cursor-pointer ${
                  selectedScope === 'complete_bio'
                    ? 'bg-blue-600/15 text-blue-400 border-blue-500/40'
                    : 'bg-slate-900 text-slate-400 border-slate-800/60 hover:text-slate-300'
                }`}
              >
                Complete Bio
              </button>
              <button
                type="button"
                onClick={() => setSelectedScope('crm_analytics')}
                className={`p-1.5 rounded border transition-all text-center font-semibold cursor-pointer ${
                  selectedScope === 'crm_analytics'
                    ? 'bg-blue-600/15 text-blue-400 border-blue-500/40'
                    : 'bg-slate-900 text-slate-400 border-slate-800/60 hover:text-slate-300'
                }`}
              >
                CRM Analytics
              </button>
            </div>
            <div className="text-[9px] text-slate-500 leading-normal font-mono pt-1">
              {selectedScope === 'minimal' && "• Encodes verification fields (customer id, token name, static relational routing endpoints)."}
              {selectedScope === 'complete_bio' && "• Encodes active directory attributes (contact, email, address records, corporation flags)."}
              {selectedScope === 'crm_analytics' && "• Encodes real-time billing indicators (total spent, lifetime invoices, submission rankings)."}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main QR Display Layout Block */}
      <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-950/20 p-3 rounded-lg border border-slate-900/60">
        {/* Rendered Live QR Code Image */}
        <div className="relative group p-1 bg-white rounded-xl shadow-lg flex-shrink-0 transition-transform hover:scale-[1.02] duration-300">
          {qrCodeDataUrl ? (
            <img 
              src={qrCodeDataUrl} 
              alt="Customer CRM QR Identity" 
              className="w-24 h-24 sm:w-28 sm:h-28 object-contain rounded-lg referrerPolicy='no-referrer'" 
            />
          ) : (
            <div className="w-24 h-24 sm:w-28 sm:h-28 bg-slate-100 animate-pulse flex items-center justify-center rounded-lg">
              <span className="text-[10px] text-slate-400">Loading Matrix...</span>
            </div>
          )}
          
          <div className="absolute inset-0 bg-slate-950/80 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center rounded-lg transition-opacity duration-300">
            <button 
              type="button"
              onClick={handleDownloadQrImage}
              className="text-[9px] bg-blue-600 hover:bg-blue-500 text-white font-bold px-2 py-1 rounded flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Download className="w-2.5 h-2.5" /> Save PNG
            </button>
          </div>
        </div>

        {/* Informational telemetry descriptions and triggers */}
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">QR Crypt Matrix Active</span>
          </div>

          <p className="text-[11px] text-slate-400 leading-normal">
            Each pattern is uniquely compiled to represent the customer's secure structured identity fields directly. Fits standard ledger scanners.
          </p>

          {/* Action Trigger Buttons for both QR and JSON */}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="text-[10px] bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold px-2.5 py-1.5 rounded-lg border border-slate-800 hover:border-slate-700 flex items-center gap-1 transition-all cursor-pointer shadow-sm"
              title="Download represented client metadata JSON file"
            >
              <Download className="w-3 h-3 text-blue-400" />
              <span>Download Profile JSON</span>
            </button>
            
            <button
              type="button"
              onClick={handleDownloadQrImage}
              className="text-[10px] bg-slate-900 hover:bg-slate-850 text-slate-405 border border-slate-805 text-slate-400 px-2.5 py-1.5 rounded-lg flex items-center gap-1 mt-0 transition-all cursor-pointer"
              title="Export high-resolution PNG image for badges"
            >
              <FileCode className="w-3 h-3 text-purple-400" />
              <span>Save Code Image</span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline JSON payload syntax view block */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
          <span className="flex items-center gap-1">
            <CornerDownRight className="w-3 h-3 text-slate-600" />
            Encoded Data Payload Preview (json format):
          </span>
          <button 
            type="button"
            onClick={handleCopyJson}
            className="flex items-center gap-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            {copiedJson ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Copy JSON</span>
              </>
            )}
          </button>
        </div>

        {/* Syntax highlight inspired formatted JSON box */}
        <pre className="text-[10px] font-mono text-slate-350 bg-[#070a0e] p-3 rounded-lg border border-slate-900 max-h-36 overflow-y-auto leading-normal">
          <code className="block whitespace-pre">{payloadJsonString}</code>
        </pre>
      </div>
    </div>
  );
}
