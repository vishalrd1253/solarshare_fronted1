import React, { useState, useEffect } from 'react';
import { Plus, Users, MapPin, Target, Send, X, Zap, Sun, Moon, Building2, CheckCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'react-hot-toast';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { OpenStreetMapProvider, GeoSearchControl } from 'leaflet-geosearch';
import { Navigate } from "react-router-dom";
import API_BASE_URL from '../config/api';

import 'leaflet/dist/leaflet.css';
import 'leaflet-geosearch/dist/geosearch.css';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

const MapEvents = ({ contribution, setContribution }) => {
  const map = useMap();
  useMapEvents({
    click(e) {
      setContribution(prev => ({ ...prev, lat: e.latlng.lat, lng: e.latlng.lng }));
    },
  });
  return contribution.lat ? <Marker position={[contribution.lat, contribution.lng]} /> : null;
};

const SearchField = ({ setContribution }) => {
  const map = useMap();
  useEffect(() => {
    const provider = new OpenStreetMapProvider();
    const searchControl = new GeoSearchControl({
      provider: provider,
      style: 'bar',
      showMarker: false,
      autoClose: true,
      keepResult: true,
    });
    map.addControl(searchControl);
    map.on('geosearch/showlocation', (result) => {
      setContribution(prev => ({
        ...prev,
        lat: result.location.y,
        lng: result.location.x,
        address: result.location.label
      }));
    });
    return () => map.removeControl(searchControl);
  }, [map, setContribution]);
  return null;
};

const ClusterMarketplace = () => {
  const { token } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();
  const [clusters, setClusters] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [selectedCluster, setSelectedCluster] = useState(null);

  const [newCluster, setNewCluster] = useState({ projectName: '', city: '', targetArea: 5000 });
  const [contribution, setContribution] = useState({ 
    address: '', 
    areaSquareFt: '', 
    expectedRent: '', 
    lat: null, 
    lng: null 
  });

  const fetchClusters = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/clusters/all`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setClusters(data);
    } catch {
      toast.error("Failed to load clusters");
    }
  };

  useEffect(() => { 
    if (!isAuthenticated) return;
    fetchClusters(); 
  }, [isAuthenticated]);

  const handleCreateCluster = async () => {
    const res = await fetch(`${API_BASE_URL}/api/clusters/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify(newCluster)
    });
    if (res.ok) {
      toast.success("Cluster started!");
      setShowCreateModal(false);
      setNewCluster({ projectName: '', city: '', targetArea: 5000 });
      fetchClusters();
    }
  };

  const handleJoinCluster = async () => {
    if (!contribution.lat) return toast.error("Please pin your location on the map");
    
    const res = await fetch(`${API_BASE_URL}/api/clusters/${selectedCluster.id}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify(contribution)
    });
    if (res.ok) {
      toast.success("Joined the pool!");
      setShowJoinModal(false);
      setContribution({ address: '', areaSquareFt: '', expectedRent: '', lat: null, lng: null });
      fetchClusters();
    }
  };

  return (
    <div className={`min-h-screen px-4 sm:px-8 py-8 transition-colors duration-300 ${
      isDarkMode ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900' : 'bg-gradient-to-br from-emerald-50 via-white to-teal-50'
    }`}>
      <div className="max-w-7xl mx-auto space-y-8">
        <div className={`relative rounded-3xl px-7 py-8 shadow-xl overflow-hidden ${
          isDarkMode ? 'bg-gradient-to-r from-emerald-700 to-teal-700' : 'bg-gradient-to-r from-emerald-500 to-teal-500'
        }`}>
          <div className="absolute inset-0 bg-black/5"></div>
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <button
                  onClick={toggleTheme}
                  className="p-2 rounded-xl bg-white/20 hover:bg-white/30 transition-colors"
                >
                  {isDarkMode ? <Sun size={18} className="text-white" /> : <Moon size={18} className="text-white" />}
                </button>
              </div>
              <p className="text-emerald-100 text-xs font-semibold uppercase tracking-widest mb-1">Marketplace</p>
              <h1 className="text-3xl font-black tracking-tight text-white">SolarPools</h1>
              <p className="text-emerald-100 text-sm mt-1 font-light">Aggregate rooftop space to hit industrial power targets.</p>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-white text-emerald-600 px-5 py-2.5 rounded-xl font-bold text-sm shadow-md hover:bg-emerald-50 transition-all active:scale-95 flex items-center gap-2"
            >
              <Plus size={17} /> Start New Pool
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 px-4 py-2 rounded-xl shadow-sm ${
            isDarkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-emerald-100'
          }`}>
            <Target size={15} className="text-emerald-500" />
            <span className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-gray-700'}`}>Active Pools ({clusters.length})</span>
          </div>
          <div className={`h-px flex-1 ${isDarkMode ? 'bg-gradient-to-r from-gray-700 to-transparent' : 'bg-gradient-to-r from-emerald-100 to-transparent'}`}></div>
        </div>

        {clusters.length === 0 ? (
          <div className={`text-center py-16 rounded-3xl ${isDarkMode ? 'bg-gray-800/50 border border-gray-700' : 'bg-white border border-dashed border-emerald-200'}`}>
            <Building2 size={48} className={`mx-auto mb-4 ${isDarkMode ? 'text-gray-600' : 'text-emerald-300'}`} />
            <h3 className={`text-xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>No Pools Yet</h3>
            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Start your first solar pool to aggregate rooftops</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {clusters.map(cluster => (
              <ClusterCard
                key={cluster.id}
                cluster={cluster}
                onJoin={() => { setSelectedCluster(cluster); setShowJoinModal(true); }}
                isDarkMode={isDarkMode}
              />
            ))}
          </div>
        )}
      </div>

      {showCreateModal && (
        <Modal title="Start New Pool" onClose={() => setShowCreateModal(false)} isDarkMode={isDarkMode}>
          <div className="space-y-6">
            <div className="space-y-2">
              <label className={`text-xs font-semibold ${isDarkMode ? 'text-gray-400' : 'text-gray-700'}`}>Project Name</label>
              <input 
                className={`w-full px-4 py-3 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-400 transition-all ${
                  isDarkMode 
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-500' 
                    : 'bg-gray-50 border-gray-200 text-gray-800 placeholder-gray-400'
                }`} 
                placeholder="Enter project name" 
                onChange={e => setNewCluster({...newCluster, projectName: e.target.value})} 
              />
            </div>
            
            <div className="space-y-2">
              <label className={`text-xs font-semibold ${isDarkMode ? 'text-gray-400' : 'text-gray-700'}`}>City/Village</label>
              <input 
                className={`w-full px-4 py-3 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-400 transition-all ${
                  isDarkMode 
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-500' 
                    : 'bg-gray-50 border-gray-200 text-gray-800 placeholder-gray-400'
                }`} 
                placeholder="Enter city name" 
                onChange={e => setNewCluster({...newCluster, city: e.target.value})} 
              />
            </div>
            
            <div className="space-y-2">
              <label className={`text-xs font-semibold ${isDarkMode ? 'text-gray-400' : 'text-gray-700'}`}>Target Area (sqft)</label>
              <input 
                type="number" 
                className={`w-full px-4 py-3 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-400 transition-all ${
                  isDarkMode 
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-500' 
                    : 'bg-gray-50 border-gray-200 text-gray-800 placeholder-gray-400'
                }`} 
                placeholder="e.g., 5000" 
                onChange={e => setNewCluster({...newCluster, targetArea: e.target.value})} 
              />
            </div>
            
            <button 
              onClick={handleCreateCluster} 
              className={`w-full py-3.5 font-semibold rounded-lg transition-all shadow-md hover:shadow-lg ${
                isDarkMode 
                  ? 'bg-emerald-600 text-white hover:bg-emerald-500' 
                  : 'bg-emerald-500 text-white hover:bg-emerald-600'
              }`}
            >
              Launch Cluster
            </button>
          </div>
        </Modal>
      )}

      {showJoinModal && (
        <Modal title={`Join ${selectedCluster?.projectName}`} onClose={() => setShowJoinModal(false)} isDarkMode={isDarkMode}>
          <div className="space-y-5 max-h-[80vh] overflow-y-auto pr-2">
            
            <div className="space-y-2">
              <label className={`text-xs font-semibold uppercase tracking-wide ${isDarkMode ? 'text-gray-400' : 'text-gray-700'}`}>Pin Your Rooftop Location</label>
              <div className="h-56 w-full rounded-xl overflow-hidden shadow-md relative z-0">
                <MapContainer center={[19.0760, 72.8777]} zoom={12} style={{ height: '100%', width: '100%' }}>
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <SearchField setContribution={setContribution} />
                  <MapEvents contribution={contribution} setContribution={setContribution} />
                </MapContainer>
                {!contribution.lat && (
                   <div className="absolute inset-0 bg-black/5 flex items-center justify-center pointer-events-none z-[1001]">
                      <div className={`px-4 py-2 rounded-lg text-xs font-medium shadow-lg border ${
                        isDarkMode ? 'bg-gray-800 text-white border-gray-700' : 'bg-white text-emerald-600 border-emerald-200'
                      }`}>
                        Click map to set location
                      </div>
                   </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label className={`text-xs font-semibold ${isDarkMode ? 'text-gray-400' : 'text-gray-700'}`}>Full Address</label>
              <input 
                value={contribution.address}
                className={`w-full px-4 py-3 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-400 transition-all ${
                  isDarkMode 
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-500' 
                    : 'bg-gray-50 border-gray-200 text-gray-800 placeholder-gray-400'
                }`} 
                placeholder="Enter your complete address" 
                onChange={e => setContribution({...contribution, address: e.target.value})} 
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className={`text-xs font-semibold ${isDarkMode ? 'text-gray-400' : 'text-gray-700'}`}>Area (Sq. Ft)</label>
                <input 
                  type="number" 
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-400 transition-all ${
                    isDarkMode 
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-500' 
                      : 'bg-gray-50 border-gray-200 text-gray-800 placeholder-gray-400'
                  }`} 
                  placeholder="e.g., 1000" 
                  onChange={e => setContribution({...contribution, areaSquareFt: e.target.value})} 
                />
              </div>
              <div className="space-y-2">
                <label className={`text-xs font-semibold ${isDarkMode ? 'text-gray-400' : 'text-gray-700'}`}>Expected Rent</label>
                <input 
                  type="number" 
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-amber-400 transition-all ${
                    isDarkMode 
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-500' 
                      : 'bg-gray-50 border-gray-200 text-gray-800 placeholder-gray-400'
                  }`} 
                  placeholder="₹ /month" 
                  onChange={e => setContribution({...contribution, expectedRent: e.target.value})} 
                />
              </div>
            </div>

            <button 
              onClick={handleJoinCluster} 
              className={`w-full py-3.5 rounded-lg font-semibold text-sm transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 ${
                contribution.lat 
                  ? isDarkMode 
                    ? 'bg-emerald-600 text-white hover:bg-emerald-500' 
                    : 'bg-emerald-500 text-white hover:bg-emerald-600'
                  : isDarkMode
                    ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                    : 'bg-gray-200 text-gray-500 cursor-not-allowed'
              }`}
            >
              {contribution.lat ? (
                <>Submit Contribution <Send size={16} /></>
              ) : (
                'Select Location on Map'
              )}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

const ClusterCard = ({ cluster, onJoin, isDarkMode }) => {
  const progress = Math.min((cluster.currentArea / cluster.targetArea) * 100, 100);
  const interestedCount = cluster.interestedCompanies?.length || 0;

  return (
    <div className={`rounded-3xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group ${
      isDarkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-100'
    }`}>
      <div className={`h-1.5 w-full ${interestedCount > 0 ? 'bg-amber-400' : 'bg-emerald-400'}`}></div>
      <div className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className={`font-bold text-lg ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{cluster.projectName}</h3>
            <p className={`text-xs flex items-center gap-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-400'}`}><MapPin size={10} /> {cluster.city}</p>
          </div>
          {interestedCount > 0 && (
            <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 px-2 py-1 rounded-lg text-[10px] font-black animate-pulse">
              <Zap size={10} fill="currentColor" /> {interestedCount} BIDS
            </div>
          )}
        </div>

        <div className="space-y-2 mb-6">
          <div className={`flex justify-between text-[10px] font-bold ${isDarkMode ? 'text-gray-400' : 'text-gray-400'}`}>
            <span>{cluster.currentArea.toLocaleString()} / {cluster.targetArea.toLocaleString()} sqft</span>
            <span className="text-emerald-500">{progress.toFixed(0)}%</span>
          </div>
          <div className={`h-1.5 rounded-full overflow-hidden ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
            <div className="h-full bg-emerald-400 transition-all duration-700" style={{ width: `${progress}%` }}></div>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <div className="flex items-center gap-1">
            {[...Array(Math.min(interestedCount, 3))].map((_, i) => (
              <div key={i} className="w-6 h-6 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white text-[10px] font-bold border-2 border-white -ml-2 first:ml-0">
                <Users size={12} />
              </div>
            ))}
          </div>
          <span className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-400'}`}>{cluster.contributions?.length || 0} contributors</span>
        </div>

        <button 
          onClick={onJoin} 
          className={`w-full py-2.5 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
            cluster.isFull 
              ? isDarkMode
                ? 'bg-gray-700 text-emerald-400 border border-emerald-600/30'
                : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
              : isDarkMode
                ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                : 'bg-emerald-500 text-white hover:bg-emerald-600'
          }`}
        >
          {cluster.isFull ? (
            <>View Details <CheckCircle size={16} /></>
          ) : (
            <>Contribute Space <Plus size={16} /></>
          )}
        </button>
      </div>
    </div>
  );
};

const Modal = ({ title, children, onClose, isDarkMode }) => (
  <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
    <div className={`rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden relative ${
      isDarkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white'
    }`}>
      <div className={`h-1.5 w-full ${isDarkMode ? 'bg-emerald-600' : 'bg-emerald-500'}`}></div>
      <div className="p-7">
        <div className="flex justify-between items-center mb-6">
          <h2 className={`text-xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{title}</h2>
          <button 
            onClick={onClose} 
            className={`p-2 rounded-xl transition-all ${
              isDarkMode 
                ? 'hover:bg-gray-700 text-gray-400 hover:text-red-400' 
                : 'hover:bg-red-50 text-gray-400 hover:text-red-500'
            }`}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  </div>
);

export default ClusterMarketplace;
