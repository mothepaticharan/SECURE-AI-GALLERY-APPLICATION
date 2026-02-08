
import React, { useState, useMemo } from 'react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Image as ImageIcon, 
  Plus, 
  LayoutDashboard, 
  Lock, 
  Globe, 
  Trash2, 
  Loader2,
  AlertCircle,
  X,
  FileSearch,
  Download
} from 'lucide-react';
import { Photo, PrivacyStatus, ViewMode } from './types';
import { analyzePhoto } from './services/geminiService';

const App: React.FC = () => {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('all');
  const [isUploading, setIsUploading] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);

  // Stats calculation
  const stats = useMemo(() => {
    return {
      total: photos.length,
      publicCount: photos.filter(p => p.status === PrivacyStatus.PUBLIC).length,
      privateCount: photos.filter(p => p.status === PrivacyStatus.PRIVATE).length,
      analyzingCount: photos.filter(p => p.status === PrivacyStatus.ANALYZING || p.status === PrivacyStatus.PENDING).length
    };
  }, [photos]);

  const filteredPhotos = useMemo(() => {
    switch (viewMode) {
      case 'public': return photos.filter(p => p.status === PrivacyStatus.PUBLIC);
      case 'private': return photos.filter(p => p.status === PrivacyStatus.PRIVATE);
      default: return photos;
    }
  }, [photos, viewMode]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const newPhotos: Photo[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const reader = new FileReader();
      
      const promise = new Promise<void>((resolve) => {
        reader.onload = (e) => {
          const base64 = e.target?.result as string;
          newPhotos.push({
            id: crypto.randomUUID(),
            name: file.name,
            url: URL.createObjectURL(file),
            base64,
            status: PrivacyStatus.PENDING,
            timestamp: Date.now(),
            size: file.size
          });
          resolve();
        };
        reader.readAsDataURL(file);
      });
      await promise;
    }

    setPhotos(prev => [...newPhotos, ...prev]);
    setIsUploading(false);
    
    processAnalysis(newPhotos);
  };

  const processAnalysis = async (photosToAnalyze: Photo[]) => {
    for (const photo of photosToAnalyze) {
      setPhotos(prev => prev.map(p => 
        p.id === photo.id ? { ...p, status: PrivacyStatus.ANALYZING } : p
      ));

      try {
        const result = await analyzePhoto(photo.base64);
        setPhotos(prev => prev.map(p => 
          p.id === photo.id ? { 
            ...p, 
            status: result.status as unknown as PrivacyStatus, 
            explanation: result.explanation 
          } : p
        ));
      } catch (error) {
        setPhotos(prev => prev.map(p => 
          p.id === photo.id ? { ...p, status: PrivacyStatus.ERROR, explanation: "Failed to analyze." } : p
        ));
      }
    }
  };

  const deletePhoto = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPhotos(prev => prev.filter(p => p.id !== id));
    if (selectedPhoto?.id === id) setSelectedPhoto(null);
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden text-slate-900">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shadow-sm">
        <div className="p-6 flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-xl shadow-lg shadow-blue-200">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">SecureLens AI</h1>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1">
          <SidebarItem 
            icon={<LayoutDashboard className="w-5 h-5" />} 
            label="All Photos" 
            active={viewMode === 'all'} 
            onClick={() => setViewMode('all')}
            count={stats.total}
          />
          <SidebarItem 
            icon={<Globe className="w-5 h-5 text-emerald-500" />} 
            label="Publicly Safe" 
            active={viewMode === 'public'} 
            onClick={() => setViewMode('public')}
            count={stats.publicCount}
          />
          <SidebarItem 
            icon={<Lock className="w-5 h-5 text-rose-500" />} 
            label="Protected Vault" 
            active={viewMode === 'private'} 
            onClick={() => setViewMode('private')}
            count={stats.privateCount}
          />
        </nav>

        <div className="p-4 mt-auto border-t border-slate-100">
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Engine Status</p>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${stats.analyzingCount > 0 ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500'}`} />
              <p className="text-xs font-semibold text-slate-600">
                {stats.analyzingCount > 0 ? `Scanning ${stats.analyzingCount} items...` : 'System Secured'}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-200 flex items-center justify-between px-8 z-10">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {viewMode === 'all' ? 'Gallery Library' : viewMode === 'public' ? 'Public Safety' : 'Privacy Vault'}
            </h2>
            <p className="text-xs font-medium text-slate-400">Total protection for your sensitive imagery</p>
          </div>
          
          <div className="flex items-center gap-4">
            <label className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-semibold transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-blue-200 active:scale-95 text-sm">
              <Plus className="w-4 h-4" />
              Add Photos
              <input type="file" multiple accept="image/*" className="hidden" onChange={handleFileUpload} />
            </label>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8 bg-slate-50/50">
          {/* Stats Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <StatCard 
              label="Library Size" 
              value={stats.total} 
              icon={<ImageIcon className="w-5 h-5 text-slate-400" />} 
              bgColor="bg-white"
            />
            <StatCard 
              label="Verified Safe" 
              value={stats.publicCount} 
              icon={<Globe className="w-5 h-5 text-emerald-600" />} 
              bgColor="bg-emerald-50"
              accentColor="text-emerald-600"
            />
            <StatCard 
              label="Highly Sensitive" 
              value={stats.privateCount} 
              icon={<Lock className="w-5 h-5 text-rose-600" />} 
              bgColor="bg-rose-50"
              accentColor="text-rose-600"
            />
          </div>

          {filteredPhotos.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-[2.5rem] text-slate-400 bg-white shadow-inner">
              <FileSearch className="w-10 h-10 mb-3 opacity-20" />
              <p className="text-base font-semibold text-slate-500">No photos in this category</p>
              <p className="text-xs">Drag and drop or use the 'Add Photos' button to begin scanning.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {filteredPhotos.map((photo) => (
                <PhotoCard 
                  key={photo.id} 
                  photo={photo} 
                  onClick={() => setSelectedPhoto(photo)}
                  onDelete={(e) => deletePhoto(photo.id, e)}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Modal / Detailed View */}
      {selectedPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4 sm:p-8">
          <div className="bg-white w-full max-w-5xl rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col md:flex-row h-full max-h-[850px] border border-white">
            {/* Image section */}
            <div className="flex-1 bg-slate-100 flex items-center justify-center relative p-6">
              <div className="relative w-full h-full flex items-center justify-center">
                <img 
                  src={selectedPhoto.url} 
                  alt={selectedPhoto.name}
                  className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl"
                />
              </div>
              <button 
                onClick={() => setSelectedPhoto(null)}
                className="absolute top-6 right-6 bg-white/90 hover:bg-white text-slate-900 p-2.5 rounded-full shadow-lg transition-all active:scale-95"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Info section */}
            <div className="w-full md:w-96 p-10 flex flex-col gap-8 border-l border-slate-100 bg-white">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-2 block">Document Name</span>
                <h3 className="text-xl font-bold text-slate-900 truncate">{selectedPhoto.name}</h3>
                <p className="text-sm font-medium text-slate-500 mt-1">
                  {(selectedPhoto.size / 1024 / 1024).toFixed(2)} MB • {new Date(selectedPhoto.timestamp).toLocaleDateString()}
                </p>
              </div>

              <div className="space-y-6">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-3 block">Risk Classification</span>
                  <div className={`flex items-center gap-4 p-5 rounded-3xl border-2 ${
                    selectedPhoto.status === PrivacyStatus.PRIVATE 
                      ? 'bg-rose-50 border-rose-100 text-rose-600' 
                      : selectedPhoto.status === PrivacyStatus.PUBLIC
                      ? 'bg-emerald-50 border-emerald-100 text-emerald-600'
                      : 'bg-slate-50 border-slate-100 text-slate-400'
                  }`}>
                    <div className={`p-2 rounded-xl ${
                      selectedPhoto.status === PrivacyStatus.PRIVATE ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
                    }`}>
                      {selectedPhoto.status === PrivacyStatus.PRIVATE ? <ShieldAlert className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="font-black text-xl tracking-tight leading-none">
                        {selectedPhoto.status === PrivacyStatus.PRIVATE ? 'PRIVATE' : selectedPhoto.status === PrivacyStatus.PUBLIC ? 'PUBLIC' : 'SCANNING'}
                      </p>
                      <p className="text-[10px] font-bold opacity-70 uppercase tracking-widest mt-1">SecureLens AI Verdict</p>
                    </div>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-3 block">Analysis Explanation</span>
                  <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 italic">
                    <p className="text-slate-600 text-sm leading-relaxed">
                      "{selectedPhoto.explanation || "The AI model is currently evaluating visual features and text contents for potential privacy leaks."}"
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-auto flex flex-col gap-3">
                <button 
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = selectedPhoto.url;
                    link.download = selectedPhoto.name;
                    link.click();
                  }}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2 active:scale-[0.98] shadow-lg shadow-slate-200"
                >
                  <Download className="w-4 h-4" /> Download File
                </button>
                <button 
                  onClick={(e) => { deletePhoto(selectedPhoto.id, e); }}
                  className="w-full bg-white hover:bg-rose-50 text-rose-600 border border-rose-100 font-bold py-4 rounded-2xl transition-all active:scale-[0.98]"
                >
                  Delete Permanently
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const SidebarItem: React.FC<{ 
  icon: React.ReactNode, 
  label: string, 
  active?: boolean, 
  onClick: () => void,
  count?: number
}> = ({ icon, label, active, onClick, count }) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 group ${
      active ? 'bg-blue-50 text-blue-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
    }`}
  >
    <div className="flex items-center gap-3">
      <span className={active ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600 transition-colors'}>
        {icon}
      </span>
      <span className="text-sm">{label}</span>
    </div>
    {count !== undefined && (
      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
        {count}
      </span>
    )}
  </button>
);

const StatCard: React.FC<{ 
  label: string, 
  value: number, 
  icon: React.ReactNode, 
  bgColor: string,
  accentColor?: string
}> = ({ label, value, icon, bgColor, accentColor }) => (
  <div className={`${bgColor} p-6 rounded-[2rem] shadow-sm border border-slate-100 transition-all hover:shadow-md`}>
    <div className="flex justify-between items-start">
      <div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{label}</p>
        <p className={`text-3xl font-black ${accentColor || 'text-slate-900'}`}>{value}</p>
      </div>
      <div className={`p-3 rounded-2xl ${accentColor ? 'bg-white shadow-sm' : 'bg-slate-50'}`}>
        {icon}
      </div>
    </div>
  </div>
);

const PhotoCard: React.FC<{ 
  photo: Photo, 
  onClick: () => void,
  onDelete: (e: React.MouseEvent) => void
}> = ({ photo, onClick, onDelete }) => (
  <div 
    onClick={onClick}
    className="group relative aspect-square bg-white rounded-3xl overflow-hidden cursor-pointer shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-100"
  >
    <img 
      src={photo.url} 
      alt={photo.name}
      className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 ${
        photo.status === PrivacyStatus.ANALYZING ? 'opacity-40 grayscale blur-[2px]' : ''
      }`}
    />
    
    {/* Overlays */}
    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
    
    {/* Status Badge */}
    <div className="absolute top-4 left-4 flex items-center gap-2">
      {photo.status === PrivacyStatus.PRIVATE && (
        <div className="bg-rose-600 text-white p-2 rounded-xl shadow-xl ring-4 ring-rose-500/10">
          <Lock className="w-3.5 h-3.5" />
        </div>
      )}
      {photo.status === PrivacyStatus.PUBLIC && (
        <div className="bg-emerald-600 text-white p-2 rounded-xl shadow-xl ring-4 ring-emerald-500/10">
          <Globe className="w-3.5 h-3.5" />
        </div>
      )}
      {photo.status === PrivacyStatus.ANALYZING && (
        <div className="bg-white/90 text-blue-600 p-2 rounded-xl shadow-xl backdrop-blur-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
        </div>
      )}
    </div>

    {/* Delete Button */}
    <button 
      onClick={onDelete}
      className="absolute top-4 right-4 bg-white/90 hover:bg-rose-600 hover:text-white text-slate-900 p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-all shadow-lg active:scale-90"
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>

    <div className="absolute bottom-4 left-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity translate-y-2 group-hover:translate-y-0 duration-300">
      <p className="text-[10px] font-bold text-white uppercase tracking-widest truncate">{photo.name}</p>
    </div>
  </div>
);

export default App;
