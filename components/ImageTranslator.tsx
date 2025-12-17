
import React, { useState, useRef } from 'react';
import { Language, TranslationResult } from '../types';
import { translateImage } from '../services/gemini';
import { Camera, Upload, Loader2, Image as ImageIcon, CheckCircle2, Copy } from 'lucide-react';

interface Props {
  targetLang: Language;
  onComplete: (item: { sourceText: string; translatedText: string; sourceLang: Language; targetLang: Language }) => void;
}

const ImageTranslator: React.FC<Props> = ({ targetLang, onComplete }) => {
  const [image, setImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setResult(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async () => {
    if (!image) return;
    setIsProcessing(true);
    try {
      const base64Data = image.split(',')[1];
      const res = await translateImage(base64Data, targetLang);
      setResult(res);
      onComplete({
        sourceText: "[圖片翻譯內容]",
        translatedText: res.translatedText,
        sourceLang: targetLang === Language.ITALIAN ? Language.CHINESE : Language.ITALIAN,
        targetLang
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const copyToClipboard = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {!image ? (
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="border-4 border-dashed border-slate-200 rounded-[40px] p-12 text-center hover:border-emerald-400 hover:bg-emerald-50 transition-all cursor-pointer group"
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            accept="image/*" 
            className="hidden" 
          />
          <div className="bg-slate-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:bg-emerald-100 group-hover:scale-110 transition-all">
            <Camera className="w-10 h-10 text-slate-400 group-hover:text-emerald-600" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">拍攝或上傳照片</h3>
          <p className="text-slate-500 max-w-xs mx-auto">
            對著菜單、標誌或文件拍照，即可自動辨識並翻譯內容。
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <div className="relative rounded-3xl overflow-hidden shadow-lg border-8 border-white bg-slate-100 group">
              <img src={image} alt="預覽圖" className="w-full h-auto max-h-[400px] object-cover" />
              <button 
                onClick={() => setImage(null)}
                className="absolute top-4 right-4 bg-white/90 hover:bg-white p-2 rounded-xl text-slate-600 shadow-lg backdrop-blur-sm"
              >
                更換照片
              </button>
            </div>
            {!result && (
              <button
                onClick={processImage}
                disabled={isProcessing}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold shadow-xl shadow-emerald-200 flex items-center justify-center gap-3 transition-all"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin" />
                    正在分析圖片內容...
                  </>
                ) : (
                  <>
                    <ImageIcon className="w-6 h-6" />
                    開始辨識並翻譯
                  </>
                )}
              </button>
            )}
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-[32px] p-8 shadow-sm border border-slate-100 min-h-[300px] flex flex-col">
              <div className="flex items-center justify-between mb-6">
                <span className="text-xs font-bold uppercase tracking-widest text-slate-400">翻譯結果</span>
                {result && (
                  <button onClick={copyToClipboard} className="text-slate-400 hover:text-emerald-600 transition-colors">
                    {copied ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <Copy className="w-5 h-5" />}
                  </button>
                )}
              </div>
              
              <div className="flex-1">
                {!result ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-300 opacity-40">
                    <Loader2 className={`w-12 h-12 mb-4 ${isProcessing ? 'animate-spin' : ''}`} />
                    <p className="font-medium">{isProcessing ? "Gemini 正在讀取文字..." : "完成掃描後將在此顯示結果"}</p>
                  </div>
                ) : (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                    <div className="text-xl md:text-2xl font-bold text-slate-900 leading-relaxed">
                      {result.translatedText}
                    </div>
                    {result.culturalNotes && (
                      <div className="bg-emerald-50 rounded-2xl p-4 text-sm text-emerald-900 leading-relaxed border border-emerald-100/50">
                        <strong className="block mb-1">背景說明：</strong>
                        {result.culturalNotes}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageTranslator;
