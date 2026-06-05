import Map from 'ol/Map.js';
import View from 'ol/View.js';
import TileLayer from 'ol/layer/Tile.js';
import OSM from 'ol/source/OSM.js';
import TileWMS from 'ol/source/TileWMS.js';
import Group from 'ol/layer/Group.js';
import Overlay from 'ol/Overlay.js';
import { toLonLat, transform } from 'ol/proj.js';

const container = document.getElementById('popup');
const content = document.getElementById('popup-content');
const closer = document.getElementById('popup-closer');

const overlay = new Overlay({
  element: container,
  autoPan: { animation: { duration: 250 } },
});

closer.onclick = function () {
  overlay.setPosition(undefined);
  closer.blur();
  return false;
};

const baseLayer = new TileLayer({
  title: 'OpenStreetMap',
  type: 'base',
  visible: true,
  source: new OSM()
});

const geoserverUrl = 'http://localhost:8080/geoserver/wms'; 

const wmsNo2December = new TileLayer({
  title: 'NO2 Dicembre 2023',
  visible: true,
  source: new TileWMS({
    url: geoserverUrl,
    params: { 'LAYERS': 'workspace_name:COUNTRY_CAMS_no2_2023_12', 'TILED': true },
    serverType: 'geoserver',
  })
});

const wmsPm25December = new TileLayer({
  title: 'PM2.5 Dicembre 2023',
  visible: false, 
  source: new TileWMS({
    url: geoserverUrl,
    params: { 'LAYERS': 'workspace_name:COUNTRY_CAMS_pm2p5_2023_12', 'TILED': true },
    serverType: 'geoserver',
  })
});


const overlayGroup = new Group({
  title: 'Qualità dell Aria',
  layers: [wmsNo2December, wmsPm25December]
});


const map = new Map({
  target: 'map',
  layers: [baseLayer, overlayGroup],
  overlays: [overlay],
  view: new View({
    center: transform([12.5, 42.0], 'EPSG:4326', 'EPSG:3857'), 
    zoom: 5
  })
});

map.on('singleclick', function (evt) {
  const viewResolution = map.getView().getResolution();
  
  
  const url = wmsNo2December.getSource().getGetFeatureInfoUrl(
    evt.coordinate,
    viewResolution,
    map.getView().getProjection(),
    { 'INFO_FORMAT': 'application/json' } 
  );

  if (url) {
    content.innerHTML = '<p>Interrogazione dati in corso...</p>';
    overlay.setPosition(evt.coordinate);

    fetch(url)
      .then((response) => response.json())
      .then((json) => {
        if (json.features && json.features.length > 0) {
          const val = json.features[0].properties.GRAY_INDEX; 
          content.innerHTML = `<strong>Valore Inquinante:</strong><br>${parseFloat(val).toFixed(2)} μg/m³`;
        } else {
          content.innerHTML = 'Nessun dato raster associato a questo punto.';
        }
      })
      .catch(() => {
        content.innerHTML = 'Errore nel recupero dati da GeoServer.';
      });
  }
});