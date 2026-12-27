import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  MapPin, 
  Car, 
  Building, 
  SlidersHorizontal, 
  Trash2, 
  Edit, 
  Calendar, 
  Activity, 
  FileText, 
  X, 
  Grid3X3,
  ExternalLink,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  CopyCheck,
  Filter,
  ArrowRight,
  ArrowLeft,
  Layers,
  AlertCircle,
  Eye,
  Info
} from 'lucide-react';
import { Asset, AssetType } from '../types';
import MenuHeroBanner from './MenuHeroBanner';

export interface DuplicateGroup {
  key: string;
  type: 'tanah' | 'kendaraan';
  identifier: string;
  normalizedKey: string;
  count: number;
  assets: Asset[];
}

export const normalizeCertificateNumber = (num?: string): string => {
  if (!num) return '';
  return num.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().trim();
};

export const normalizePlateNumber = (plate?: string): string => {
  if (!plate) return '';
  return plate.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().trim();
};

interface DatabaseListProps {
  assets: Asset[];
  onEditAsset: (asset: Asset) => void;
  onDeleteAsset: (id: string) => void;
  userRole?: 'admin' | 'viewer';
}

export default function DatabaseList({ assets, onEditAsset, onDeleteAsset, userRole = 'viewer' }: DatabaseListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<AssetType | 'all'>('tanah');
  const [showFilters, setShowFilters] = useState(false);

  // Duplicate Data Detector States
  const [filterOnlyDuplicates, setFilterOnlyDuplicates] = useState(false);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [selectedDuplicateGroup, setSelectedDuplicateGroup] = useState<DuplicateGroup | null>(null);
  const [duplicateSearchTerm, setDuplicateSearchTerm] = useState('');
  const [duplicateTypeTab, setDuplicateTypeTab] = useState<'all' | 'tanah' | 'kendaraan'>('all');

  // Deep conditions
  const [filterSertifikat, setFilterSertifikat] = useState<string>('all');
  const [filterKondisi, setFilterKondisi] = useState<string>('all');
  const [filterJenisKendaraan, setFilterJenisKendaraan] = useState<string>('all');

  // Active Inspect State
  const [activeInspectId, setActiveInspectId] = useState<string | null>(null);
  
  // Confirm Delete Dialog
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Computed Duplicate Detection
  const { duplicateGroups, duplicateAssetIdSet, duplicateAssetGroupMap, totalDuplicateAssetsCount } = useMemo(() => {
    const certMap = new Map<string, { identifier: string; items: Asset[] }>();
    const plateMap = new Map<string, { identifier: string; items: Asset[] }>();

    assets.forEach(asset => {
      if (asset.type === 'tanah' && asset.nomerSertifikat) {
        const norm = normalizeCertificateNumber(asset.nomerSertifikat);
        if (norm.length >= 3) {
          if (!certMap.has(norm)) {
            certMap.set(norm, { identifier: asset.nomerSertifikat.trim(), items: [] });
          }
          certMap.get(norm)!.items.push(asset);
        }
      } else if (asset.type === 'kendaraan' && asset.nomorPolisi) {
        const norm = normalizePlateNumber(asset.nomorPolisi);
        if (norm.length >= 2) {
          if (!plateMap.has(norm)) {
            plateMap.set(norm, { identifier: asset.nomorPolisi.trim().toUpperCase(), items: [] });
          }
          plateMap.get(norm)!.items.push(asset);
        }
      }
    });

    const groups: DuplicateGroup[] = [];
    const idSet = new Set<string>();
    const groupMap = new Map<string, DuplicateGroup>();

    certMap.forEach(({ identifier, items }, norm) => {
      if (items.length > 1) {
        const group: DuplicateGroup = {
          key: `cert-${norm}`,
          type: 'tanah',
          identifier,
          normalizedKey: norm,
          count: items.length,
          assets: items
        };
        groups.push(group);
        items.forEach(a => {
          idSet.add(a.id);
          groupMap.set(a.id, group);
        });
      }
    });

    plateMap.forEach(({ identifier, items }, norm) => {
      if (items.length > 1) {
        const group: DuplicateGroup = {
          key: `plate-${norm}`,
          type: 'kendaraan',
          identifier,
          normalizedKey: norm,
          count: items.length,
          assets: items
        };
        groups.push(group);
        items.forEach(a => {
          idSet.add(a.id);
          groupMap.set(a.id, group);
        });
      }
    });

    return {
      duplicateGroups: groups,
      duplicateAssetIdSet: idSet,
      duplicateAssetGroupMap: groupMap,
      totalDuplicateAssetsCount: idSet.size
    };
  }, [assets]);

  // Modal filtered duplicate groups
  const modalFilteredDuplicateGroups = useMemo(() => {
    return duplicateGroups.filter(g => {
      if (duplicateTypeTab !== 'all' && g.type !== duplicateTypeTab) return false;
      if (duplicateSearchTerm.trim()) {
        const q = duplicateSearchTerm.toLowerCase();
        const matchesIdent = g.identifier.toLowerCase().includes(q);
        const matchesAsset = g.assets.some(a => {
          if (a.type === 'tanah') {
            return (a.atasNamaSertifikat || '').toLowerCase().includes(q) || (a.lokasi || '').toLowerCase().includes(q);
          } else if (a.type === 'kendaraan') {
            return (a.merk || '').toLowerCase().includes(q) || (a.atasNama || '').toLowerCase().includes(q);
          }
          return false;
        });
        return matchesIdent || matchesAsset;
      }
      return true;
    });
  }, [duplicateGroups, duplicateTypeTab, duplicateSearchTerm]);

  // Computed filtered list
  const filteredAssets = useMemo(() => {
    return assets.filter(asset => {
      // 0. Filter only duplicates if active
      if (filterOnlyDuplicates && !duplicateAssetIdSet.has(asset.id)) return false;

      // 1. Type Filter (if filterOnlyDuplicates is active and selectedType is 'all', show all duplicates)
      if (selectedType !== 'all' && asset.type !== selectedType) return false;

      // 2. Deep Filters
      if (asset.type === 'tanah') {
        if (filterSertifikat !== 'all' && asset.jenisSertifikat !== filterSertifikat) return false;
      }
      if (asset.type === 'kendaraan') {
        if (filterKondisi !== 'all' && asset.kondisiKendaraan !== filterKondisi) return false;
        if (filterJenisKendaraan !== 'all' && asset.jenisKendaraan !== filterJenisKendaraan) return false;
      }
      if (asset.type === 'bangunan') {
        if (filterKondisi !== 'all' && asset.kondisi !== filterKondisi) return false;
      }

      // 3. Text Search
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();

      if (asset.type === 'tanah') {
        return (
          asset.nomerSertifikat.toLowerCase().includes(term) ||
          asset.atasNamaSertifikat.toLowerCase().includes(term) ||
          asset.lokasi.toLowerCase().includes(term) ||
          asset.penggunaan.toLowerCase().includes(term) ||
          asset.tempatSimpanBerkas.toLowerCase().includes(term)
        );
      } else if (asset.type === 'kendaraan') {
        const pjd = asset.penanggungJawabDaerah || '';
        const tbp = asset.tanggalBulanPajak || '';
        return (
          (asset.nomorPolisi || '').toLowerCase().includes(term) ||
          (asset.merk || '').toLowerCase().includes(term) ||
          (asset.atasNama || '').toLowerCase().includes(term) ||
          (asset.jenisKendaraan || '').toLowerCase().includes(term) ||
          String(asset.tahunPembuatan || '').includes(term) ||
          pjd.toLowerCase().includes(term) ||
          tbp.toLowerCase().includes(term)
        );
      } else {
        // bangunan
        return (
          asset.namaBangunan.toLowerCase().includes(term) ||
          asset.lokasi.toLowerCase().includes(term) ||
          asset.penggunaanBangunan.toLowerCase().includes(term) ||
          asset.nomerPBG.toLowerCase().includes(term) ||
          asset.nomerSLF.toLowerCase().includes(term) ||
          (asset.keteranganKerusakan || '').toLowerCase().includes(term)
        );
      }
    });
  }, [assets, filterOnlyDuplicates, duplicateAssetIdSet, selectedType, filterSertifikat, filterKondisi, filterJenisKendaraan, searchTerm]);

  const activeInspectAsset = useMemo(() => {
    return assets.find(a => a.id === activeInspectId) || null;
  }, [assets, activeInspectId]);

  const handleTriggerDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteConfirmId(id);
  };

  const handleConfirmDelete = () => {
    if (deleteConfirmId) {
      onDeleteAsset(deleteConfirmId);
      if (activeInspectId === deleteConfirmId) {
        setActiveInspectId(null);
      }
      setDeleteConfirmId(null);
    }
  };

  const handleEdit = (asset: Asset, e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveInspectId(null);
    onEditAsset(asset);
  };

  return (
    <div className="space-y-4 pb-24">
       {/* Header Hero Banner */}
      <MenuHeroBanner
        title="DATABASE & PENCARIAN ASET MADIUN"
        subtitle="Cari, filter, dan telusuri seluruh berkas aset daerah Madiun yang tersimpan di sistem."
        badgeText="TIM PENGHIMPUN BENDA SABILILLAH"
        rightElement={
          <span className="bg-sky-700/40 text-sky-200 border border-sky-600/30 text-xs font-bold px-3 py-1 rounded-xl">
            📦 {assets.length} Unit Aset
          </span>
        }
      />

       {/* Pendeteksi Data Ganda Bar / Banner */}
      {totalDuplicateAssetsCount > 0 ? (
        <div className="bg-gradient-to-r from-rose-50 via-amber-50 to-orange-50 dark:from-rose-950/70 dark:via-amber-950/50 dark:to-orange-950/40 p-4 sm:p-4.5 rounded-2xl border-2 border-rose-300 dark:border-rose-800/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-rose-600 text-white shrink-0 mt-0.5 shadow-sm">
              <AlertTriangle className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider bg-rose-600 text-white px-2 py-0.5 rounded-full shadow-2xs">
                  ⚠️ PERINGATAN DATA GANDA
                </span>
                <span className="text-xs font-mono font-bold text-rose-800 dark:text-rose-300">
                  {duplicateGroups.length} Kelompok ({totalDuplicateAssetsCount} Aset Terduplikasi)
                </span>
              </div>
              <h4 className="text-sm font-black text-slate-900 dark:text-white mt-1">
                Terdeteksi Duplikasi Nomor Sertifikat Tanah atau Plat Kendaraan
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Ditemukan nomor identitas resmi aset yang terdaftar lebih dari 1 kali. Silakan periksa atau bersihkan data duplikat.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start md:self-center shrink-0">
            <button
              type="button"
              onClick={() => setFilterOnlyDuplicates(!filterOnlyDuplicates)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                filterOnlyDuplicates
                  ? 'bg-rose-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/50'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{filterOnlyDuplicates ? 'Tampilkan Semua Data' : `Filter ${totalDuplicateAssetsCount} Data Ganda`}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedDuplicateGroup(null);
                setShowDuplicateModal(true);
              }}
              className="px-3.5 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-black shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <span>Buka Panel Resolusi</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 rounded-lg">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <div>
              <span className="font-extrabold text-emerald-900 dark:text-emerald-200 block">
                Pemeriksaan Data Ganda: 100% Unik
              </span>
              <span className="text-slate-500 dark:text-slate-400 block text-[11px]">
                Seluruh {assets.length} aset memiliki Nomor Sertifikat Tanah &amp; Plat Nomor yang unik. Tidak ditemukan duplikasi data.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedDuplicateGroup(null);
              setShowDuplicateModal(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-slate-700 text-[11px] font-bold cursor-pointer transition-colors shrink-0"
          >
            Info Deteksi
          </button>
        </div>
      )}

      {/* Modern Search Controls */}
      <div className="space-y-3">
        <div className="relative flex items-center text-slate-800 dark:text-slate-100">
          <Search className="absolute left-3.5 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
          <input
            type="text"
            placeholder="Cari nopol, sertifikat, nama pemilik, dll..."
            className="w-full bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm focus:border-sky-500 dark:focus:border-sky-500 focus:outline-none transition-all h-11"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button 
              onClick={() => setSearchTerm('')}
              className="absolute right-3 p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 focus:outline-none"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Categories Chips */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none snap-x">
          <button
            onClick={() => { setSelectedType('all'); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap snap-center transition-all focus:outline-none flex items-center gap-1.5 cursor-pointer border-2 ${
              selectedType === 'all' && !filterOnlyDuplicates
                ? 'bg-slate-800 dark:bg-slate-100 border-slate-900 dark:border-white text-white dark:text-slate-900 shadow-sm' 
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            🌐 Semua ({assets.length})
          </button>
          <button
            onClick={() => { setSelectedType('tanah'); }}
            className={`px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap snap-center transition-all focus:outline-none flex items-center gap-1.5 cursor-pointer border-2 ${
              selectedType === 'tanah' && !filterOnlyDuplicates
                ? 'bg-sky-600 border-sky-700 text-white shadow-sm' 
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            🏘️ Tanah ({assets.filter(a => a.type === 'tanah').length})
          </button>
          <button
            onClick={() => { setSelectedType('kendaraan'); }}
            className={`px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap snap-center transition-all focus:outline-none flex items-center gap-1.5 cursor-pointer border-2 ${
              selectedType === 'kendaraan' && !filterOnlyDuplicates
                ? 'bg-amber-500 border-amber-600 text-slate-950 shadow-sm' 
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            🚐 Kendaraan ({assets.filter(a => a.type === 'kendaraan').length})
          </button>
          <button
            onClick={() => { setSelectedType('bangunan'); }}
            className={`px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap snap-center transition-all focus:outline-none flex items-center gap-1.5 cursor-pointer border-2 ${
              selectedType === 'bangunan' && !filterOnlyDuplicates
                ? 'bg-purple-600 border-purple-700 text-white shadow-sm' 
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            🏢 Bangunan ({assets.filter(a => a.type === 'bangunan').length})
          </button>

          {/* Data Ganda Filter Chip */}
          <button
            onClick={() => {
              setFilterOnlyDuplicates(!filterOnlyDuplicates);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap snap-center transition-all focus:outline-none flex items-center gap-1.5 cursor-pointer border-2 ${
              filterOnlyDuplicates
                ? 'bg-rose-600 border-rose-700 text-white shadow-sm ring-2 ring-rose-400/50' 
                : totalDuplicateAssetsCount > 0
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300 hover:bg-rose-100'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <span>{totalDuplicateAssetsCount > 0 ? '⚠️' : '🛡️'}</span>
            <span>Data Ganda ({totalDuplicateAssetsCount})</span>
            {totalDuplicateAssetsCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping inline-block" />
            )}
          </button>
        </div>

        {/* Active Filter Notice if filterOnlyDuplicates is active */}
        {filterOnlyDuplicates && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 rounded-xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-rose-800 dark:text-rose-200">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>
                Menampilkan <strong>{filteredAssets.length} aset</strong> yang terdeteksi data ganda (No. Sertifikat / Plat kembar).
              </span>
            </div>
            <button
              type="button"
              onClick={() => setFilterOnlyDuplicates(false)}
              className="text-rose-700 dark:text-rose-300 font-black underline hover:text-rose-900 cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        )}

        {/* Dynamic Filters Button */}
        {selectedType !== 'all' && (
          <div className="flex justify-end">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all cursor-pointer ${
                showFilters || filterSertifikat !== 'all' || filterKondisi !== 'all' || filterJenisKendaraan !== 'all'
                  ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
                  : 'text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>Detail Filters</span>
              {(filterSertifikat !== 'all' || filterKondisi !== 'all' || filterJenisKendaraan !== 'all') && (
                <span className="w-2 h-2 rounded-full bg-sky-600 inline-block ml-0.5" />
              )}
            </button>
          </div>
        )}

        {/* Expanded Deep Filters panel */}
        <AnimatePresence>
          {showFilters && selectedType !== 'all' && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden bg-gray-50 dark:bg-slate-800/90 p-4 rounded-xl border border-gray-200 dark:border-slate-700 space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                {/* 1. If Category is Tanah */}
                {selectedType === 'tanah' && (
                  <div className="flex flex-col space-y-1">
                    <label className="text-[10px] uppercase font-bold text-gray-500 dark:text-slate-400">Jenis Sertifikat</label>
                    <select
                      value={filterSertifikat}
                      onChange={(e) => setFilterSertifikat(e.target.value)}
                      className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-lg p-2 text-xs focus:outline-none"
                    >
                      <option value="all">Semua Jenis</option>
                      <option value="SHM">SHM</option>
                      <option value="WAQAF">WAQAF</option>
                      <option value="SHGB">SHGB</option>
                      <option value="LETER C">LETER C</option>
                    </select>
                  </div>
                )}

                {/* 2. If Category is Kendaraan */}
                {selectedType === 'kendaraan' && (
                  <>
                    <div className="flex flex-col space-y-1">
                      <label className="text-[10px] uppercase font-bold text-gray-500 dark:text-slate-400">Jenis Kendaraan</label>
                      <select
                        value={filterJenisKendaraan}
                        onChange={(e) => setFilterJenisKendaraan(e.target.value)}
                        className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-lg p-2 text-xs focus:outline-none"
                      >
                        <option value="all">Semua Jenis</option>
                        <option value="MOTOR">MOTOR</option>
                        <option value="MOBIL">MOBIL</option>
                        <option value="ELF">ELF</option>
                        <option value="BUS">BUS</option>
                      </select>
                    </div>

                    <div className="flex flex-col space-y-1">
                      <label className="text-[10px] uppercase font-bold text-gray-500 dark:text-slate-400">Kondisi Kendaraan</label>
                      <select
                        value={filterKondisi}
                        onChange={(e) => setFilterKondisi(e.target.value)}
                        className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-lg p-2 text-xs focus:outline-none"
                      >
                        <option value="all">Semua Kondisi</option>
                        <option value="BAIK">BAIK</option>
                        <option value="RUSAK RINGAN">RUSAK RINGAN</option>
                        <option value="RUSAK BERAT">RUSAK BERAT</option>
                      </select>
                    </div>
                  </>
                )}

                {/* 3. If Category is Bangunan */}
                {selectedType === 'bangunan' && (
                  <div className="flex flex-col space-y-1">
                    <label className="text-[10px] uppercase font-bold text-gray-500 dark:text-slate-400">Kondisi Bangunan</label>
                    <select
                      value={filterKondisi}
                      onChange={(e) => setFilterKondisi(e.target.value)}
                      className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-lg p-2 text-xs focus:outline-none"
                    >
                      <option value="all">Semua Kondisi</option>
                      <option value="BAIK">BAIK</option>
                      <option value="RUSAK RINGAN">RUSAK RINGAN</option>
                      <option value="RUSAK BERAT">RUSAK BERAT</option>
                    </select>
                  </div>
                )}
              </div>
              
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setFilterSertifikat('all');
                    setFilterKondisi('all');
                    setFilterJenisKendaraan('all');
                  }}
                  className="text-[11px] text-rose-600 dark:text-rose-400 font-bold hover:underline cursor-pointer"
                >
                  Reset Filter Detail
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Database Listing cards */}
      <div className="space-y-3">
        {filteredAssets.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 text-center py-12 rounded-2xl border-2 border-slate-200 dark:border-slate-700 p-6 space-y-2">
            <X className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <span className="block text-sm font-black text-slate-800 dark:text-slate-100">Aset Tidak Ditemukan</span>
            <p className="text-slate-400 dark:text-slate-400 text-xs max-w-xs mx-auto">
              Tidak ada data yang cocok dengan kriteria pencarian "{searchTerm}" atau filter aktif Anda.
            </p>
          </div>
        ) : (
          filteredAssets.map((asset) => {
            const isTanah = asset.type === 'tanah';
            const isKendaraan = asset.type === 'kendaraan';
            const isBangunan = asset.type === 'bangunan';
            const isDuplicate = duplicateAssetIdSet.has(asset.id);
            const dupGroup = duplicateAssetGroupMap.get(asset.id);

            let cardBorderHover = 'hover:border-sky-400 dark:hover:border-sky-500';
            let tagColor = 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800';
            let emojiIcon = '🏘️';
            let emojiBg = 'bg-sky-50 dark:bg-sky-950/50';

            if (isKendaraan) {
              cardBorderHover = 'hover:border-amber-400 dark:hover:border-amber-500';
              tagColor = 'bg-amber-100 dark:bg-amber-950/70 text-slate-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800';
              emojiIcon = '🚐';
              emojiBg = 'bg-amber-50 dark:bg-amber-950/50';
            } else if (isBangunan) {
              cardBorderHover = 'hover:border-purple-400 dark:hover:border-purple-500';
              tagColor = 'bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800';
              emojiIcon = '🏢';
              emojiBg = 'bg-purple-50 dark:bg-purple-950/50';
            }

            return (
              <motion.div
                key={asset.id}
                layoutId={`card-${asset.id}`}
                onClick={() => setActiveInspectId(asset.id)}
                className={`rounded-2xl p-4 shadow-sm relative overflow-hidden transition-all duration-150 cursor-pointer active:scale-[0.99] border-2 ${
                  isDuplicate
                    ? 'border-rose-400 dark:border-rose-600 bg-rose-50/20 dark:bg-rose-950/20 hover:border-rose-500'
                    : `bg-white dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 ${cardBorderHover}`
                }`}
              >
                {/* Visual Alert if duplicate */}
                {isDuplicate && dupGroup && (
                  <div className="mb-3 p-2.5 rounded-xl bg-gradient-to-r from-rose-100 via-rose-50 to-amber-50 dark:from-rose-950/80 dark:via-rose-900/40 dark:to-amber-950/40 border border-rose-300 dark:border-rose-800 flex items-center justify-between gap-2 shadow-2xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="p-1 rounded-lg bg-rose-600 text-white shrink-0">
                        <AlertTriangle className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <span className="text-[11px] font-black text-rose-900 dark:text-rose-200 block truncate">
                          TERDETEKSI DATA GANDA ({dupGroup.count}x di Database)
                        </span>
                        <span className="text-[10px] text-rose-700 dark:text-rose-300 font-mono block truncate">
                          {dupGroup.type === 'tanah' ? 'No. Sertifikat' : 'Plat'}: <strong className="underline">{dupGroup.identifier}</strong>
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedDuplicateGroup(dupGroup);
                        setShowDuplicateModal(true);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black uppercase tracking-wider shrink-0 transition-colors shadow-2xs cursor-pointer"
                    >
                      Bandingkan ({dupGroup.count})
                    </button>
                  </div>
                )}
                {/* Visual Accent Badge */}
                <div className="flex justify-between items-start gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shadow-xs ${emojiBg}`}>
                      {emojiIcon}
                    </div>
                    <div>
                      {/* Name Header */}
                      <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 tracking-tight leading-snug">
                        {isTanah && `${asset.jenisSertifikat} - No. ${asset.nomerSertifikat}`}
                        {isKendaraan && `${asset.merk} (${asset.nomorPolisi})`}
                        {isBangunan && asset.namaBangunan}
                      </h3>
                      
                      {/* Sub-label */}
                      <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 flex items-center gap-1 font-mono">
                        {isTanah && `An. ${asset.atasNamaSertifikat}`}
                        {isKendaraan && `An. ${asset.atasNama}`}
                        {isBangunan && `PBG: ${asset.nomerPBG || '-'}`}
                      </p>
                    </div>
                  </div>

                  {/* Top-Right Badge */}
                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                    <span className={`px-2.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${tagColor}`}>
                      {asset.type}
                    </span>
                    {asset.sedangDipinjam && (
                      <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-200 border border-amber-250 dark:border-amber-800 text-[8px] font-black uppercase tracking-wide flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-amber-600 rounded-full animate-pulse" /> DIPINJAM
                      </span>
                    )}
                  </div>
                </div>

                {/* Compact Stats Grid */}
                <div className="mt-4 grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 dark:border-slate-700/80 text-[11px] text-slate-600 dark:text-slate-300">
                  <div>
                    <span className="block text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider text-[8px]">
                      {isKendaraan ? 'Penanggung Jawab' : 'Lokasi Penempatan'}
                    </span>
                    <span className="truncate block font-semibold mt-0.5 text-slate-700 dark:text-slate-200">
                      {isKendaraan ? (asset.penanggungJawabDaerah || 'Umum') : asset.lokasi}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider text-[8px]">Karakteristik Aset</span>
                    <span className="block text-[11px] truncate mt-0.5 font-semibold text-slate-700 dark:text-slate-200">
                      {isTanah && `Guna: ${asset.penggunaan}${asset.luasTanah ? ` | Luas: ${asset.luasTanah} m²` : ''}`}
                      {isKendaraan && `Kondisi: ${asset.kondisiKendaraan}${asset.tanggalBulanPajak ? ` | Pajak s/d: ${asset.tanggalBulanPajak}` : ''}`}
                      {isBangunan && `Luas: ${asset.luasBangunan} m²`}
                    </span>
                  </div>
                </div>

                {/* Tempat Simpan Berkas Badge */}
                {((asset as any).tempatSimpanBerkas && (asset as any).tempatSimpanBerkas !== '-') && (
                  <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center">
                    <span className="inline-flex items-center gap-1 text-[10px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-md border border-amber-200/80 dark:border-amber-800 truncate max-w-[85%] font-medium">
                      <span className="font-black text-amber-700 dark:text-amber-400 shrink-0">📁 Simpan:</span>
                      <span className="truncate font-semibold">{(asset as any).tempatSimpanBerkas}</span>
                    </span>
                  </div>
                )}

                {/* Hover Indicator */}
                <div className="absolute bottom-2 right-4 text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-0.5 font-bold opacity-0 group-hover:opacity-100 md:opacity-100">
                  Detail <ExternalLink className="w-2.5 h-2.5" />
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* DETAILED INSPECT MODAL (DRAWER LOOK) */}
      <AnimatePresence>
        {activeInspectId && activeInspectAsset && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center px-0 md:px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 cursor-pointer"
              onClick={() => setActiveInspectId(null)}
            />
            {/* Modal Body */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="relative bg-white dark:bg-slate-900 w-full max-w-md rounded-t-3xl md:rounded-3xl shadow-xl p-6 z-10 max-h-[85vh] overflow-y-auto space-y-6 pb-12 border border-slate-200 dark:border-slate-800"
            >
              {/* Close Bar */}
              <div className="w-12 h-1.5 bg-gray-200 dark:bg-slate-700 rounded-full mx-auto mb-2 md:hidden" onClick={() => setActiveInspectId(null)} />
              
              <div className="flex justify-between items-start">
                <span className="bg-sky-900 text-white px-3 py-1 rounded-full text-[10px] font-black tracking-widest uppercase">
                  DETAIL ASET {activeInspectAsset.type}
                </span>
                <button
                  onClick={() => setActiveInspectId(null)}
                  className="p-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-full text-gray-500 dark:text-slate-400 transition-all focus:outline-none cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Inspect Header Title */}
              <div className="space-y-1">
                <h3 className="text-lg font-black text-gray-900 dark:text-white leading-tight">
                  {activeInspectAsset.type === 'tanah' && `Tanah: ${activeInspectAsset.jenisSertifikat}`}
                  {activeInspectAsset.type === 'kendaraan' && activeInspectAsset.merk}
                  {activeInspectAsset.type === 'bangunan' && activeInspectAsset.namaBangunan}
                </h3>
                <p className="text-gray-400 dark:text-slate-500 text-xs font-mono">ID: {activeInspectAsset.id}</p>
              </div>

              {/* Core Attributes Panel */}
              <div className="bg-gray-50 dark:bg-slate-800/80 p-4 rounded-2xl border border-gray-150 dark:border-slate-700 divide-y divide-gray-150 dark:divide-slate-700 space-y-3.5">
                
                {/* TANAH FIELDS */}
                {activeInspectAsset.type === 'tanah' && (
                  <>
                    <div className="pt-0 flex flex-col">
                      <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Jenis Sertifikat</span>
                      <span className="text-xs font-bold text-gray-800 dark:text-slate-100 mt-0.5">{activeInspectAsset.jenisSertifikat}</span>
                    </div>
                    <div className="pt-3 flex flex-col">
                      <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Nomor Sertifikat</span>
                      <span className="text-xs font-mono font-bold text-gray-800 dark:text-slate-100 mt-0.5">{activeInspectAsset.nomerSertifikat}</span>
                    </div>
                    <div className="pt-3 flex flex-col">
                      <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Atas Nama Sertifikat</span>
                      <span className="text-xs font-bold text-gray-800 dark:text-slate-100 mt-0.5">{activeInspectAsset.atasNamaSertifikat}</span>
                    </div>
                    <div className="pt-3 flex flex-col">
                      <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Lokasi / Kecamatan</span>
                      <span className="text-xs font-semibold text-gray-800 dark:text-slate-200 mt-0.5">{activeInspectAsset.lokasi}</span>
                    </div>
                    {activeInspectAsset.koordinatGoogleMaps && (
                      <div className="pt-3 flex flex-col">
                        <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Koordinat Google Maps</span>
                        <a 
                          href={activeInspectAsset.koordinatGoogleMaps.startsWith('http') ? activeInspectAsset.koordinatGoogleMaps : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activeInspectAsset.koordinatGoogleMaps)}`} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="text-xs font-bold text-sky-600 dark:text-sky-400 hover:text-sky-800 dark:hover:text-sky-300 hover:underline mt-0.5 flex items-center gap-1"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                          Buka Google Maps
                        </a>
                      </div>
                    )}
                    <div className="pt-3 flex flex-col">
                      <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Penggunaan / Hak Guna</span>
                      <span className="text-xs font-semibold text-gray-800 dark:text-slate-200 mt-0.5">{activeInspectAsset.penggunaan || '-'}</span>
                    </div>
                    {activeInspectAsset.luasTanah !== undefined && activeInspectAsset.luasTanah !== null && activeInspectAsset.luasTanah !== '' && (
                      <div className="pt-3 flex flex-col">
                        <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Luas Tanah</span>
                        <span className="text-xs font-bold text-gray-800 dark:text-slate-100 mt-0.5">{activeInspectAsset.luasTanah} m²</span>
                      </div>
                    )}
                    <div className="pt-3 flex flex-col">
                      <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Tempat Simpan Berkas Fisik</span>
                      <span className="text-xs font-semibold text-gray-800 dark:text-slate-200 mt-0.5">{activeInspectAsset.tempatSimpanBerkas || '-'}</span>
                    </div>
                  </>
                )}

                {/* KENDARAAN FIELDS */}
                {activeInspectAsset.type === 'kendaraan' && (
                  <>
                    <div className="pt-0 flex flex-col">
                      <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Jenis Kendaraan Mobilisasi</span>
                      <span className="text-xs font-bold text-gray-800 dark:text-slate-100 mt-0.5">{activeInspectAsset.jenisKendaraan}</span>
                    </div>
                    <div className="pt-3 flex flex-col">
                      <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Nomor Polisi (Nopol)</span>
                      <span className="text-xs font-mono font-bold text-gray-800 dark:text-slate-100 mt-0.5">{activeInspectAsset.nomorPolisi}</span>
                    </div>
                    <div className="pt-3 flex flex-col">
                      <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Atas Nama Pemilik STNK</span>
                      <span className="text-xs font-bold text-gray-800 dark:text-slate-100 mt-0.5">{activeInspectAsset.atasNama}</span>
                    </div>
                    <div className="pt-3 flex flex-col">
                      <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Tahun Pembuatan</span>
                      <span className="text-xs font-bold text-gray-800 dark:text-slate-100 mt-0.5">{activeInspectAsset.tahunPembuatan || '-'}</span>
                    </div>
                    <div className="pt-3 flex flex-col">
                      <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Kondisi Kendaraan</span>
                      <span className="text-xs mt-0.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          activeInspectAsset.kondisiKendaraan === 'BAIK' ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300' :
                          activeInspectAsset.kondisiKendaraan === 'RUSAK RINGAN' ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300' :
                          'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300'
                        }`}>
                          {activeInspectAsset.kondisiKendaraan}
                        </span>
                      </span>
                    </div>
                    {activeInspectAsset.tanggalBulanPajak && (
                      <div className="pt-3 flex flex-col">
                        <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Batas Akhir Pajak</span>
                        <span className="text-xs font-bold text-gray-800 dark:text-slate-100 mt-0.5">📅 {activeInspectAsset.tanggalBulanPajak}</span>
                      </div>
                    )}
                    {activeInspectAsset.penanggungJawabDaerah && (
                      <div className="pt-3 flex flex-col">
                        <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Penanggung Jawab</span>
                        <span className="text-xs font-bold text-gray-800 dark:text-slate-100 mt-0.5">📍 {activeInspectAsset.penanggungJawabDaerah}</span>
                      </div>
                    )}
                  </>
                )}

                {/* BANGUNAN FIELDS */}
                {activeInspectAsset.type === 'bangunan' && (
                  <>
                    <div className="pt-0 flex flex-col">
                      <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Nama Gedung</span>
                      <span className="text-xs font-bold text-gray-800 dark:text-slate-100 mt-0.5">{activeInspectAsset.namaBangunan}</span>
                    </div>
                    <div className="pt-3 flex flex-col">
                      <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Lokasi / Kecamatan</span>
                      <span className="text-xs font-semibold text-gray-800 dark:text-slate-200 mt-0.5">{activeInspectAsset.lokasi}</span>
                    </div>
                    {activeInspectAsset.koordinatGoogleMaps && (
                      <div className="pt-3 flex flex-col">
                        <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Koordinat Google Maps</span>
                        <a 
                          href={activeInspectAsset.koordinatGoogleMaps.startsWith('http') ? activeInspectAsset.koordinatGoogleMaps : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activeInspectAsset.koordinatGoogleMaps)}`} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="text-xs font-bold text-sky-600 dark:text-sky-400 hover:text-sky-800 dark:hover:text-sky-300 hover:underline mt-0.5 flex items-center gap-1"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                          Buka Google Maps
                        </a>
                      </div>
                    )}
                    <div className="pt-3 flex flex-col">
                      <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Luas Bangunan</span>
                      <span className="text-xs font-bold text-gray-800 dark:text-slate-100 mt-0.5">{activeInspectAsset.luasBangunan} M²</span>
                    </div>
                    <div className="pt-3 flex flex-col">
                      <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Fungsi Penggunaan</span>
                      <span className="text-xs font-semibold text-gray-800 dark:text-slate-200 mt-0.5">{activeInspectAsset.penggunaanBangunan}</span>
                    </div>
                    <div className="pt-3 grid grid-cols-2 gap-2">
                      <div className="flex flex-col">
                        <span className="text-[8px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Nomor PBG (IMB)</span>
                        <span className="text-[11px] font-mono text-gray-700 dark:text-slate-300 truncate mt-0.5">{activeInspectAsset.nomerPBG || '-'}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[8px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Nomor SLF</span>
                        <span className="text-[11px] font-mono text-gray-700 dark:text-slate-300 truncate mt-0.5">{activeInspectAsset.nomerSLF || '-'}</span>
                      </div>
                    </div>
                    <div className="pt-3 flex flex-col">
                      <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold uppercase tracking-wider">Kondisi Fisik Gedung</span>
                      <span className="text-xs mt-0.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          activeInspectAsset.kondisi === 'BAIK' ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300' :
                          activeInspectAsset.kondisi === 'RUSAK RINGAN' ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300' :
                          'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300'
                        }`}>
                          {activeInspectAsset.kondisi}
                        </span>
                      </span>
                    </div>
                    {activeInspectAsset.kondisi !== 'BAIK' && (
                      <div className="pt-3 flex flex-col">
                        <span className="text-[10px] text-rose-800 dark:text-rose-300 font-bold uppercase tracking-wider">Keterangan Hambatan / Kerusakan</span>
                        <p className="text-xs text-rose-950 dark:text-rose-200 mt-1 italic font-medium leading-relaxed bg-rose-50/50 dark:bg-rose-950/40 p-2.5 rounded-xl border border-rose-100 dark:border-rose-900/60">
                          {activeInspectAsset.keteranganKerusakan || '-'}
                        </p>
                      </div>
                    )}
                  </>
                )}

                {/* Status Peminjaman Berkas Aktif */}
                {activeInspectAsset.sedangDipinjam && activeInspectAsset.peminjamanAktif && (
                  <div className="pt-3.5 border-t border-gray-200 dark:border-slate-700 mt-2 space-y-2 bg-amber-50/50 dark:bg-amber-950/40 p-3 rounded-2xl border border-amber-200 dark:border-amber-800 text-left">
                    <span className="text-[10px] text-amber-900 dark:text-amber-300 font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                      <span>📖</span> Status Berkas: Sedang Dipinjam
                    </span>
                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-gray-800 dark:text-slate-200">
                        Peminjam: <span className="text-gray-950 dark:text-white font-extrabold">{activeInspectAsset.peminjamanAktif.peminjamName}</span> ({activeInspectAsset.peminjamanAktif.peminjamJabatan})
                      </p>
                      <p className="text-gray-500 dark:text-slate-400 text-[10px]">
                        Kontak: <strong className="text-gray-800 dark:text-slate-200 font-bold">{activeInspectAsset.peminjamanAktif.peminjamKontak}</strong> | Petugas: <strong className="text-gray-800 dark:text-slate-200 font-bold">{activeInspectAsset.peminjamanAktif.namaPetugas}</strong>
                      </p>
                      <p className="text-gray-500 dark:text-slate-400 text-[10px]">
                        Tgl Pinjam: <strong className="text-gray-800 dark:text-slate-200 font-bold">{activeInspectAsset.peminjamanAktif.tanggalPinjam}</strong> 
                        {activeInspectAsset.peminjamanAktif.tanggalKembaliRencana && ` | Rencana Kembali: ${activeInspectAsset.peminjamanAktif.tanggalKembaliRencana}`}
                      </p>
                      <p className="text-gray-600 dark:text-slate-300 text-[11px] leading-relaxed italic border-l-2 border-amber-300 dark:border-amber-500 pl-2.5 mt-2 bg-white/60 dark:bg-slate-800/80 p-1.5 rounded">
                        "{activeInspectAsset.peminjamanAktif.keperluan}"
                      </p>
                    </div>
                  </div>
                )}

                {/* Riwayat Peminjaman Berkas (History) */}
                {activeInspectAsset.riwayatPeminjaman && activeInspectAsset.riwayatPeminjaman.length > 0 && (
                  <div className="pt-4 border-t border-gray-200 dark:border-slate-700 mt-2 space-y-2 text-left">
                    <span className="text-[10px] text-gray-800 dark:text-slate-200 font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                      <span>📜</span> Riwayat Peminjaman Berkas
                    </span>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {activeInspectAsset.riwayatPeminjaman.map((log, idx) => (
                        <div key={idx} className="bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl p-2.5 text-[11px] leading-relaxed space-y-1.5">
                          <div className="flex justify-between items-center text-gray-700 dark:text-slate-300 font-bold">
                            <span>Peminjam: <strong className="font-extrabold text-gray-950 dark:text-white">{log.peminjamName}</strong></span>
                            <span className="text-[9px] text-gray-400 dark:text-slate-400 font-mono bg-white dark:bg-slate-700 px-1.5 py-0.5 rounded border border-gray-150 dark:border-slate-600">{log.peminjamJabatan}</span>
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 grid grid-cols-2 gap-2 pt-0.5 border-t border-gray-100 dark:border-slate-700">
                            <div>
                              <span className="block text-[8px] text-gray-400 dark:text-slate-500 font-bold uppercase tracking-wider">Masa Pinjam</span>
                              <span>{log.tanggalPinjam} s.d {log.tanggalKembaliRiil}</span>
                            </div>
                            <div>
                              <span className="block text-[8px] text-gray-400 dark:text-slate-500 font-bold uppercase tracking-wider">Serah / Terima</span>
                              <span>{log.namaPetugas}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Riwayat Balik Nama (History) */}
                {activeInspectAsset.riwayatBalikNama && activeInspectAsset.riwayatBalikNama.length > 0 && (
                  <div className="pt-4 border-t border-gray-200 dark:border-slate-700 mt-2 space-y-2">
                    <span className="text-[10px] text-gray-800 dark:text-slate-200 font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                      <span>📜</span> Riwayat Balik Nama (Kepemilikan Sebelumnya)
                    </span>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {activeInspectAsset.riwayatBalikNama.map((log, idx) => (
                        <div key={idx} className="bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl p-3 text-[11px] leading-relaxed space-y-2">
                          <div className="flex justify-between items-center text-gray-700 dark:text-slate-300 font-bold">
                            <span>Pemilik Sebelumnya:</span>
                            <span className="text-[9px] text-gray-400 dark:text-slate-400 font-mono bg-white dark:bg-slate-700 px-1.5 py-0.5 rounded border border-gray-150 dark:border-slate-600">{log.tanggalSelesai}</span>
                          </div>
                          <p className="font-extrabold text-gray-900 dark:text-white text-xs bg-white/60 dark:bg-slate-700/60 p-1.5 rounded border border-gray-100 dark:border-slate-600">{log.atasNamaLama}</p>
                          
                          <div className="grid grid-cols-2 gap-2 text-[10px] text-gray-500 dark:text-slate-400 pt-1">
                            <div>
                              <span className="block text-[8px] text-gray-400 dark:text-slate-500 font-bold uppercase tracking-wider text-left">No. Dokumen Lama</span>
                              <span className="font-mono text-gray-800 dark:text-slate-200 font-semibold">{log.nomerSertifikatLama}</span>
                            </div>
                            <div>
                              <span className="block text-[8px] text-sky-600 dark:text-sky-400 font-bold uppercase tracking-wider text-left">No. Dokumen Baru</span>
                              <span className="font-mono text-sky-800 dark:text-sky-300 font-bold">{log.nomorSertifikatBaru}</span>
                            </div>
                          </div>
                          {log.catatanLama && (
                            <div className="text-[10px] text-gray-500 dark:text-slate-400 italic bg-amber-50/30 dark:bg-amber-950/30 p-2 rounded border border-amber-100/50 dark:border-amber-900/50">
                              <span className="not-italic text-[8px] font-black text-amber-800 dark:text-amber-300 uppercase block mb-0.5">Catatan Terakhir:</span>
                              {log.catatanLama}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Shared Properties */}
                <div className="pt-3 flex justify-between text-[10px] text-gray-400 dark:text-slate-500 font-mono">
                  <span>Waktu Terdaftar:</span>
                  <span>{new Date(activeInspectAsset.createdAt).toLocaleString('id-ID')}</span>
                </div>
              </div>

              {/* Action Buttons inside Drawer */}
              <div className="space-y-3">
                {userRole === 'admin' ? (
                  <div className="flex gap-2.5">
                    <button
                      onClick={(e) => handleEdit(activeInspectAsset, e)}
                      className="flex-1 py-3 border border-sky-600 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 focus:outline-none cursor-pointer active:scale-95 shadow-xs"
                    >
                      <Edit className="w-4 h-4 text-sky-100" />
                      Edit / Sunting Data
                    </button>

                    <button
                      onClick={(e) => handleTriggerDelete(activeInspectAsset.id, e)}
                      className="flex-1 py-3 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100/80 dark:hover:bg-rose-900/50 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 focus:outline-none cursor-pointer active:scale-95 shadow-2xs"
                    >
                      <Trash2 className="w-4 h-4 text-rose-500" /> Hapus Aset
                    </button>
                  </div>
                ) : (
                  <div className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center" title="Mode Terkunci (Khusus Admin)">
                    <span className="text-base">🔒</span>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DUPLICATE DATA RESOLUTION & AUDIT MODAL */}
      <AnimatePresence>
        {showDuplicateModal && (
          <div className="fixed inset-0 bg-black/75 z-55 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 cursor-pointer"
              onClick={() => {
                setShowDuplicateModal(false);
                setSelectedDuplicateGroup(null);
              }}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 15 }}
              transition={{ type: 'spring', damping: 25, stiffness: 260 }}
              className="relative bg-white dark:bg-slate-900 w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl border-2 border-slate-200 dark:border-slate-800 flex flex-col z-10 overflow-hidden my-auto"
            >
              {/* Modal Header */}
              <div className="p-5 sm:p-6 border-b border-slate-150 dark:border-slate-800 bg-gradient-to-r from-slate-50 via-rose-50/40 to-slate-50 dark:from-slate-900 dark:via-rose-950/20 dark:to-slate-900 flex items-start justify-between gap-4 shrink-0">
                <div className="flex items-start gap-3.5">
                  <div className={`p-3 rounded-2xl shrink-0 shadow-xs ${
                    totalDuplicateAssetsCount > 0 
                      ? 'bg-rose-600 text-white' 
                      : 'bg-emerald-600 text-white'
                  }`}>
                    {totalDuplicateAssetsCount > 0 ? (
                      <AlertTriangle className="w-6 h-6 animate-pulse" />
                    ) : (
                      <ShieldCheck className="w-6 h-6" />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        totalDuplicateAssetsCount > 0
                          ? 'bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-800'
                          : 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800'
                      }`}>
                        {totalDuplicateAssetsCount > 0 ? '⚠️ DETEKTOR DATA GANDA' : '🛡️ AUDIT DATA BERSIH'}
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400">
                        Pemeriksaan No. Sertifikat &amp; Plat Nomor
                      </span>
                    </div>
                    <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1">
                      {totalDuplicateAssetsCount > 0 
                        ? 'Pusat Audit & Resolusi Data Ganda' 
                        : 'Hasil Pemeriksaan: Tidak Ada Data Ganda'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Pendeteksi otomatis memindai seluruh aset tanah (Nomor Hak Sertifikat) dan kendaraan (Plat Nomor) dengan normalisasi spasi &amp; tanda baca.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowDuplicateModal(false);
                    setSelectedDuplicateGroup(null);
                  }}
                  className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full text-slate-500 dark:text-slate-400 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Content Area */}
              <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
                {totalDuplicateAssetsCount === 0 ? (
                  /* Zero Duplicates: Positive Clean State */
                  <div className="text-center py-8 px-4 space-y-4 max-w-lg mx-auto">
                    <div className="w-16 h-16 rounded-3xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-inner">
                      <CheckCircle2 className="w-9 h-9 stroke-[2.5]" />
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-base font-black text-slate-900 dark:text-white">
                        Seluruh Data Unik (100% Bersih)
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        Sistem tidak menemukan satu pun Nomor Sertifikat Tanah maupun Plat Nomor Kendaraan yang terdaftar ganda di database. Seluruh {assets.length} aset memiliki identitas resmi yang valid dan terpisah.
                      </p>
                    </div>

                    <div className="p-4 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700/80 text-left space-y-2 text-xs">
                      <span className="font-extrabold text-slate-800 dark:text-slate-200 block text-[11px] uppercase tracking-wider">
                        ℹ️ Standar Deteksi Duplikasi:
                      </span>
                      <ul className="space-y-1.5 text-slate-600 dark:text-slate-300 text-[11px] list-disc list-inside">
                        <li>
                          <strong>Sertifikat Tanah:</strong> Normalisasi angka dan huruf menghapus spasi, titik, garis miring, dan pemisah (cth. <code className="bg-slate-200 dark:bg-slate-700 px-1 rounded">01.02.03...</code> vs <code className="bg-slate-200 dark:bg-slate-700 px-1 rounded">010203...</code> dianggap sama).
                        </li>
                        <li>
                          <strong>Plat Kendaraan:</strong> Format plat dibersihkan dari spasi (cth. <code className="bg-slate-200 dark:bg-slate-700 px-1 rounded">B 1234 ABC</code> vs <code className="bg-slate-200 dark:bg-slate-700 px-1 rounded">B1234ABC</code> terdeteksi sebagai kendaraan yang sama).
                        </li>
                        <li>
                          <strong>Peringatan Input:</strong> Formulir pendaftaran juga dilengkapi pencegah data ganda saat menginput aset baru.
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowDuplicateModal(false)}
                      className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 rounded-xl text-xs font-black cursor-pointer shadow-sm transition-all"
                    >
                      Tutup Hasil Audit
                    </button>
                  </div>
                ) : (
                  /* Duplicates Found: Inspection and Resolution View */
                  <>
                    {/* Metrics Banner */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-2xl border border-rose-200 dark:border-rose-900/60">
                        <span className="text-[10px] text-rose-700 dark:text-rose-400 font-bold uppercase tracking-wider block">
                          Total Data Terduplikasi
                        </span>
                        <span className="text-xl font-black text-rose-900 dark:text-rose-200 mt-0.5 block">
                          {totalDuplicateAssetsCount} Aset
                        </span>
                      </div>
                      <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-2xl border border-amber-200 dark:border-amber-900/60">
                        <span className="text-[10px] text-amber-700 dark:text-amber-400 font-bold uppercase tracking-wider block">
                          Kelompok Duplikasi
                        </span>
                        <span className="text-xl font-black text-amber-900 dark:text-amber-200 mt-0.5 block">
                          {duplicateGroups.length} Kelompok
                        </span>
                      </div>
                      <div className="p-3 bg-sky-50 dark:bg-sky-950/40 rounded-2xl border border-sky-200 dark:border-sky-900/60">
                        <span className="text-[10px] text-sky-700 dark:text-sky-400 font-bold uppercase tracking-wider block">
                          Sertifikat Tanah Kembar
                        </span>
                        <span className="text-xl font-black text-sky-900 dark:text-sky-200 mt-0.5 block">
                          {duplicateGroups.filter(g => g.type === 'tanah').length} Kelompok
                        </span>
                      </div>
                      <div className="p-3 bg-orange-50 dark:bg-orange-950/40 rounded-2xl border border-orange-200 dark:border-orange-900/60">
                        <span className="text-[10px] text-orange-700 dark:text-orange-400 font-bold uppercase tracking-wider block">
                          Plat Kendaraan Kembar
                        </span>
                        <span className="text-xl font-black text-orange-900 dark:text-orange-200 mt-0.5 block">
                          {duplicateGroups.filter(g => g.type === 'kendaraan').length} Kelompok
                        </span>
                      </div>
                    </div>

                    {/* FOCUS VIEW: Comparing a specific duplicate group */}
                    {selectedDuplicateGroup ? (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => setSelectedDuplicateGroup(null)}
                            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 cursor-pointer transition-colors"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Kembali ke Semua Kelompok Duplikat</span>
                          </button>

                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-black uppercase tracking-wider">
                              {selectedDuplicateGroup.type === 'tanah' ? '📜 Sertifikat Tanah' : '🚗 Plat Kendaraan'}
                            </span>
                            <span className="font-mono text-sm font-extrabold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-900">
                              {selectedDuplicateGroup.identifier}
                            </span>
                          </div>
                        </div>

                        <div className="p-3.5 bg-rose-50/70 dark:bg-rose-950/40 rounded-2xl border border-rose-200 dark:border-rose-900/60 text-xs text-rose-900 dark:text-rose-200">
                          <strong>Perbandingan Berdampingan:</strong> Ditemukan <strong>{selectedDuplicateGroup.count} rekaman</strong> dengan identitas yang sama. Silakan periksa isi masing-masing data di bawah ini untuk menentukan rekaman mana yang harus diperbarui atau dihapus.
                        </div>

                        {/* Comparative Cards Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {selectedDuplicateGroup.assets.map((asset, index) => {
                            const isTanah = asset.type === 'tanah';
                            const isKendaraan = asset.type === 'kendaraan';

                            return (
                              <div
                                key={asset.id}
                                className="bg-white dark:bg-slate-800/90 rounded-2xl p-4.5 border-2 border-rose-300 dark:border-rose-800/80 shadow-sm space-y-3.5 relative"
                              >
                                <div className="flex items-start justify-between gap-2 border-b border-slate-150 dark:border-slate-700/80 pb-3">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="w-6 h-6 rounded-lg bg-rose-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                                        #{index + 1}
                                      </span>
                                      <span className="text-xs font-bold font-mono text-slate-800 dark:text-slate-200">
                                        ID: {asset.id}
                                      </span>
                                    </div>
                                    <h4 className="text-sm font-black text-slate-900 dark:text-white mt-1">
                                      {isTanah && `${asset.jenisSertifikat} - ${asset.nomerSertifikat}`}
                                      {isKendaraan && `${asset.merk} (${asset.nomorPolisi})`}
                                    </h4>
                                  </div>

                                  <div className="flex flex-col items-end gap-1 shrink-0">
                                    <span className="text-[9px] font-mono text-slate-400 dark:text-slate-400">
                                      Didaftarkan: {new Date(asset.createdAt).toLocaleDateString('id-ID')}
                                    </span>
                                    {asset.sedangDipinjam ? (
                                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-black uppercase">
                                        Dipinjam
                                      </span>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-black uppercase">
                                        Aman di Brankas
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* Detailed comparison rows */}
                                <div className="space-y-2 text-xs divide-y divide-slate-100 dark:divide-slate-700/60">
                                  <div className="pt-1 grid grid-cols-3 gap-2">
                                    <span className="text-slate-400 dark:text-slate-500 font-bold uppercase text-[9px]">Atas Nama:</span>
                                    <span className="col-span-2 font-extrabold text-slate-800 dark:text-slate-100">
                                      {isTanah && asset.atasNamaSertifikat}
                                      {isKendaraan && asset.atasNama}
                                    </span>
                                  </div>

                                  <div className="pt-2 grid grid-cols-3 gap-2">
                                    <span className="text-slate-400 dark:text-slate-500 font-bold uppercase text-[9px]">
                                      {isTanah ? 'Lokasi Tanah:' : 'Penanggung Jawab:'}
                                    </span>
                                    <span className="col-span-2 font-semibold text-slate-700 dark:text-slate-200">
                                      {isTanah && asset.lokasi}
                                      {isKendaraan && (asset.penanggungJawabDaerah || 'Umum')}
                                    </span>
                                  </div>

                                  <div className="pt-2 grid grid-cols-3 gap-2">
                                    <span className="text-slate-400 dark:text-slate-500 font-bold uppercase text-[9px]">
                                      Tempat Simpan Berkas:
                                    </span>
                                    <span className="col-span-2 font-semibold text-amber-800 dark:text-amber-300">
                                      📁 {((asset as any).tempatSimpanBerkas && (asset as any).tempatSimpanBerkas !== '-') 
                                        ? (asset as any).tempatSimpanBerkas 
                                        : 'Belum Ditentukan'}
                                    </span>
                                  </div>

                                  {isTanah && (
                                    <div className="pt-2 grid grid-cols-3 gap-2">
                                      <span className="text-slate-400 dark:text-slate-500 font-bold uppercase text-[9px]">Penggunaan &amp; Luas:</span>
                                      <span className="col-span-2 text-slate-700 dark:text-slate-200 font-medium">
                                        {asset.penggunaan || '-'} {asset.luasTanah ? `(${asset.luasTanah} m²)` : ''}
                                      </span>
                                    </div>
                                  )}

                                  {isKendaraan && (
                                    <div className="pt-2 grid grid-cols-3 gap-2">
                                      <span className="text-slate-400 dark:text-slate-500 font-bold uppercase text-[9px]">Tahun &amp; Kondisi:</span>
                                      <span className="col-span-2 text-slate-700 dark:text-slate-200 font-medium">
                                        Tahun {asset.tahunPembuatan || '-'} | Kondisi: <strong>{asset.kondisiKendaraan}</strong>
                                      </span>
                                    </div>
                                  )}
                                </div>

                                {/* Action Buttons */}
                                <div className="pt-3 border-t border-slate-150 dark:border-slate-700/80 flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowDuplicateModal(false);
                                      setActiveInspectId(asset.id);
                                    }}
                                    className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer transition-colors flex items-center justify-center gap-1"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Lihat Detail</span>
                                  </button>

                                  {userRole === 'admin' && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setShowDuplicateModal(false);
                                          onEditAsset(asset);
                                        }}
                                        className="flex-1 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer transition-colors flex items-center justify-center gap-1 shadow-2xs"
                                      >
                                        <Edit className="w-3.5 h-3.5" />
                                        <span>Edit Data Ini</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => {
                                          setDeleteConfirmId(asset.id);
                                        }}
                                        className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-900 cursor-pointer transition-colors"
                                        title="Hapus data ganda ini"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      /* LIST VIEW: All Duplicate Groups */
                      <div className="space-y-4">
                        {/* Filters & Search */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                            <button
                              type="button"
                              onClick={() => setDuplicateTypeTab('all')}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                duplicateTypeTab === 'all'
                                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                              }`}
                            >
                              Semua ({duplicateGroups.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setDuplicateTypeTab('tanah')}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                duplicateTypeTab === 'tanah'
                                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                              }`}
                            >
                              📜 Sertifikat ({duplicateGroups.filter(g => g.type === 'tanah').length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setDuplicateTypeTab('kendaraan')}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                duplicateTypeTab === 'kendaraan'
                                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                              }`}
                            >
                              🚗 Kendaraan ({duplicateGroups.filter(g => g.type === 'kendaraan').length})
                            </button>
                          </div>

                          <div className="relative flex-1 max-w-sm">
                            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                              type="text"
                              value={duplicateSearchTerm}
                              onChange={(e) => setDuplicateSearchTerm(e.target.value)}
                              placeholder="Cari no. sertifikat, plat, nama..."
                              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                            />
                            {duplicateSearchTerm && (
                              <button
                                type="button"
                                onClick={() => setDuplicateSearchTerm('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* List of Groups */}
                        <div className="space-y-3">
                          {modalFilteredDuplicateGroups.length === 0 ? (
                            <div className="text-center py-8 text-slate-500 text-xs">
                              Tidak ada data ganda yang cocok dengan pencarian kata kunci "{duplicateSearchTerm}".
                            </div>
                          ) : (
                            modalFilteredDuplicateGroups.map((group) => (
                              <div
                                key={group.key}
                                className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/60 border border-rose-200 dark:border-rose-900/60 hover:border-rose-400 transition-all space-y-3"
                              >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <div className="flex items-center gap-2.5">
                                    <span className="p-2 rounded-xl bg-rose-600 text-white text-xs font-black shrink-0">
                                      {group.type === 'tanah' ? '📜' : '🚗'}
                                    </span>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-rose-700 dark:text-rose-400">
                                          {group.type === 'tanah' ? 'Nomor Sertifikat Kembar' : 'Plat Nomor Kembar'}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 text-[10px] font-extrabold border border-rose-300 dark:border-rose-800">
                                          {group.count} Data Duplikat
                                        </span>
                                      </div>
                                      <span className="font-mono text-sm sm:text-base font-black text-slate-900 dark:text-white block mt-0.5">
                                        {group.identifier}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 self-start sm:self-center">
                                    <button
                                      type="button"
                                      onClick={() => setSelectedDuplicateGroup(group)}
                                      className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black transition-colors cursor-pointer shadow-2xs flex items-center gap-1.5"
                                    >
                                      <span>Bandingkan &amp; Resolusi</span>
                                      <ArrowRight className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {/* Preview of Assets in this Group */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/60 text-xs">
                                  {group.assets.map((a, i) => (
                                    <div
                                      key={a.id}
                                      onClick={() => setSelectedDuplicateGroup(group)}
                                      className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col justify-between hover:border-rose-400 cursor-pointer transition-colors"
                                    >
                                      <div>
                                        <span className="text-[9px] font-mono text-slate-400 block">
                                          Aset #{i + 1} • ID: {a.id}
                                        </span>
                                        <span className="font-bold text-slate-900 dark:text-white truncate block mt-0.5">
                                          {a.type === 'tanah' ? `An. ${a.atasNamaSertifikat}` : `${a.merk} - ${a.atasNama}`}
                                        </span>
                                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                                          📍 {a.type === 'tanah' ? a.lokasi : (a.penanggungJawabDaerah || 'Umum')}
                                        </span>
                                      </div>
                                      <div className="mt-2 pt-1 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between text-[9px] text-amber-700 dark:text-amber-400 font-semibold">
                                        <span className="truncate">
                                          📁 {((a as any).tempatSimpanBerkas && (a as any).tempatSimpanBerkas !== '-') ? (a as any).tempatSimpanBerkas : 'Belum isi'}
                                        </span>
                                        <span className="text-slate-400 font-normal">
                                          {new Date(a.createdAt).toLocaleDateString('id-ID')}
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 sm:p-5 border-t border-slate-150 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between gap-3 shrink-0">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Tip: Pastikan setiap sertifikat tanah &amp; plat kendaraan bersifat unik untuk ketertiban arsip fisik &amp; audit BPK/Yayasan.
                </span>
                <div className="flex items-center gap-2">
                  {totalDuplicateAssetsCount > 0 && !filterOnlyDuplicates && (
                    <button
                      type="button"
                      onClick={() => {
                        setFilterOnlyDuplicates(true);
                        setShowDuplicateModal(false);
                      }}
                      className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
                    >
                      Filter Tabel Utama ({totalDuplicateAssetsCount})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowDuplicateModal(false);
                      setSelectedDuplicateGroup(null);
                    }}
                    className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {deleteConfirmId && (
          <div className="fixed inset-0 bg-black/70 z-55 flex items-center justify-center px-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 max-w-sm w-full rounded-2xl p-5 shadow-xl border border-gray-100 dark:border-slate-800 space-y-4"
            >
              <div className="text-center space-y-2">
                <div className="p-3 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-full w-12 h-12 flex items-center justify-center mx-auto">
                  <Trash2 className="w-6 h-6 stroke-2" />
                </div>
                <h3 className="text-sm font-black text-gray-950 dark:text-white">Konfirmasi Hapus Aset?</h3>
                <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed">
                  Tindakan ini permanen. Seluruh data aset yang terhapus tidak dapat dipulihkan dari basis data servermaupun local storage.
                </p>
              </div>

              <div className="flex gap-2.5">
                <button
                  onClick={handleConfirmDelete}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold focus:outline-none cursor-pointer"
                >
                  Ya, Hapus
                </button>
                <button
                  onClick={() => setDeleteConfirmId(null)}
                  className="flex-1 py-2.5 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 rounded-xl text-xs font-bold focus:outline-none cursor-pointer bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700"
                >
                  Batal
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
