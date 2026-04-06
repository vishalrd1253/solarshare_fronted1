import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import { Target, MapPin } from 'lucide-react'; 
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

const SearchField = ({ setFormData }) => {
  const map = useMap();
  useEffect(() => {
    const provider = new OpenStreetMapProvider();
    const searchControl = new GeoSearchControl({
      provider: provider,
      style: 'bar',
      showMarker: false,
      autoClose: true,
      retainZoomLevel: false,
      animateZoom: true,
      keepResult: true,
      searchLabel: 'Search for your location...',
    });
    map.addControl(searchControl);
    map.on('geosearch/showlocation', (result) => {
      setFormData(prev => ({
        ...prev,
        lat: result.location.y,
        lng: result.location.x,
        address: result.location.label
      }));
    });
    return () => map.removeControl(searchControl);
  }, [map, setFormData]);
  return null;
};

const CreateListing = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { isDarkMode } = useTheme();
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    address: '',
    areaSquareFt: '',
    city: '',
    expectedRent: '',
    description: '',
    lat: 19.0760, 
    lng: 72.8777
  });

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const LocationMarker = () => {
    useMapEvents({
      click(e) {
        setFormData(prev => ({ ...prev, lat: e.latlng.lat, lng: e.latlng.lng }));
      },
    });

    return formData.lat ? (
      <>
        <Marker position={[formData.lat, formData.lng]} />
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-[1000] pointer-events-none w-[90%] sm:w-auto">
          <div className="bg-white/90 backdrop-blur-md border border-emerald-200 px-4 py-2 rounded-2xl shadow-xl flex items-center justify-center gap-3">
            <div className="bg-emerald-500 p-1.5 rounded-lg">
              <Target size={16} className="text-white" />
            </div>
            <div className="flex gap-4">
              <div className="flex flex-col">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">Latitude</span>
                <span className="text-sm font-mono font-bold text-gray-700">{formData.lat.toFixed(6)}</span>
              </div>
              <div className="w-px h-8 bg-gray-200"></div>
              <div className="flex flex-col">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">Longitude</span>
                <span className="text-sm font-mono font-bold text-gray-700">{formData.lng.toFixed(6)}</span>
              </div>
            </div>
          </div>
        </div>
      </>
    ) : null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/listings/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      if (response.ok) {
        toast.success("Rooftop listed successfully!");
        navigate('/dashboard');
      } else {
        toast.error("Failed to create listing");
      }
    } catch {
      toast.error("Connection error. Please check if backend is running.");
    } finally {
      setSubmitting(false);
    }
  };

  

  return (
    <div className={`min-h-screen flex items-center justify-center px-0 py-4 sm:px-4 sm:py-12 transition-colors duration-300 ${
      isDarkMode 
        ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900' 
        : 'bg-gradient-to-br from-emerald-50 via-white to-teal-50'
    }`}>
      <div className="w-full max-w-6xl px-4">
        <div className={`rounded-3xl shadow-2xl overflow-hidden flex flex-col lg:flex-row ${
          isDarkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-emerald-100'
        } ${isDarkMode ? 'shadow-gray-900/50' : 'shadow-emerald-200/50'}`}>
          
          <div className="w-full h-[350px] lg:h-auto lg:flex-1 bg-gray-100 relative overflow-hidden order-1 lg:order-2">
            <MapContainer 
                center={[19.0760, 72.8777]} 
                zoom={11} 
                style={{ height: "100%", width: "100%" }}
                scrollWheelZoom={false}
            >
              <TileLayer 
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; OpenStreetMap contributors'
              />
              <SearchField setFormData={setFormData} />
              <LocationMarker />
            </MapContainer>
            
            <div className={`absolute top-4 left-4 z-[1000] ${isDarkMode ? 'bg-gray-800/90 text-white' : 'bg-white/90 text-gray-800'} backdrop-blur-md px-4 py-2 rounded-xl shadow-lg`}>
              <div className="flex items-center gap-2">
                <MapPin size={16} className="text-emerald-500" />
                <span className="text-sm font-semibold">Click map to set location</span>
              </div>
            </div>
          </div>

          <div className={`w-full lg:w-[400px] p-8 sm:p-10 border-t lg:border-t-0 lg:border-r order-2 lg:order-1 ${
            isDarkMode ? 'border-gray-700 bg-gray-800' : 'border-gray-100 bg-white'
          }`}>
            <div className="mb-8">
                <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Property Info</h2>
                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-400'}`}>Specify details for solar installers</p>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className={`text-xs font-bold ${isDarkMode ? 'text-gray-400' : 'text-gray-400'} uppercase tracking-widest mb-2 block`}>Full Address</label>
                <input required 
                  value={formData.address}
                  placeholder="123 Main Street, Andheri West"
                  className={`w-full p-3.5 rounded-xl border text-sm outline-none transition-all ${
                    isDarkMode 
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-500 focus:ring-2 focus:ring-emerald-500' 
                      : 'bg-gray-50 border-gray-200 text-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-emerald-400 focus:bg-white'
                  }`}
                  onChange={(e) => setFormData({...formData, address: e.target.value})} 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`text-xs font-bold ${isDarkMode ? 'text-gray-400' : 'text-gray-400'} uppercase tracking-widest mb-2 block`}>City</label>
                  <input required 
                    value={formData.city}
                    placeholder="Mumbai"
                    className={`w-full p-3.5 rounded-xl border text-sm outline-none transition-all ${
                      isDarkMode 
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-500 focus:ring-2 focus:ring-emerald-500' 
                        : 'bg-gray-50 border-gray-200 text-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-emerald-400 focus:bg-white'
                    }`}
                    onChange={(e) => setFormData({...formData, city: e.target.value})} 
                  />
                </div>
                <div>
                  <label className={`text-xs font-bold ${isDarkMode ? 'text-gray-400' : 'text-gray-400'} uppercase tracking-widest mb-2 block`}>Area (sqft)</label>
                  <input type="number" required 
                    value={formData.areaSquareFt}
                    placeholder="1500"
                    className={`w-full p-3.5 rounded-xl border text-sm outline-none transition-all ${
                      isDarkMode 
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-500 focus:ring-2 focus:ring-emerald-500' 
                        : 'bg-gray-50 border-gray-200 text-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-emerald-400 focus:bg-white'
                    }`}
                    onChange={(e) => setFormData({...formData, areaSquareFt: e.target.value})} 
                  />
                </div>
              </div>

              <div>
                <label className={`text-xs font-bold ${isDarkMode ? 'text-gray-400' : 'text-gray-400'} uppercase tracking-widest mb-2 block`}>Monthly Rent (₹)</label>
                <input type="number" required 
                  value={formData.expectedRent}
                  placeholder="15000"
                  className={`w-full p-3.5 rounded-xl border text-sm outline-none transition-all ${
                    isDarkMode 
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-500 focus:ring-2 focus:ring-emerald-500' 
                      : 'bg-gray-50 border-gray-200 text-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-emerald-400 focus:bg-white'
                  }`}
                  onChange={(e) => setFormData({...formData, expectedRent: e.target.value})} 
                />
              </div>

              <button 
                type="submit" 
                disabled={submitting}
                className={`w-full py-4 rounded-2xl font-bold shadow-lg transition-all active:scale-[0.98] mt-6 flex items-center justify-center gap-2 ${
                  submitting ? 'opacity-70 cursor-not-allowed' : ''
                } ${
                  isDarkMode 
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white' 
                    : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-emerald-200'
                }`}
              >
                {submitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    Publishing...
                  </>
                ) : (
                  'Publish Listing'
                )}
              </button>
            </form>
          </div>

        </div>
      </div>
    </div>
  );
};

export default CreateListing;
