// ---------------- Firebase configuration ----------------
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// ---------------- Your Existing Code ----------------

// Elements
const tripForm = document.getElementById('tripForm');
const tripLogs = document.getElementById('tripLogs');
const totalTripsEl = document.getElementById('totalTrips');
const fab = document.getElementById('fab');
const datetimeInput = document.getElementById('datetime');
const startBtn = document.querySelector('.hero-start-btn');

// Counter
let totalTrips = 0;

// Automatically set current date & time
function setCurrentDateTime() {
  const now = new Date();
  datetimeInput.value = now.toISOString().slice(0,16);
}
setCurrentDateTime();

// Map initialization
const map = L.map('map').setView([10.8505,76.2711],7);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
  maxZoom:19,
  attribution:'© OpenStreetMap'
}).addTo(map);

// Route colors by mode
const modeColors = {
  'Car':'#3B82F6',
  'Bus':'#F59E0B',
  'Train':'#10B981',
  'Bicycle':'#8B5CF6',
  'Walk':'#EF4444'
};

// Get coordinates from city/place name using OpenStreetMap Nominatim
async function getCoordinates(place) {
  const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(place)}`);
  const data = await res.json();
  if (data.length > 0) {
    return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
  }
  return null;
}

// Add trip marker + colored route using real coordinates
async function addTripMarker(origin, destination, mode) {
  const startCoords = await getCoordinates(origin);
  const endCoords = await getCoordinates(destination);

  if (!startCoords || !endCoords) {
    alert("Could not find coordinates for the entered locations.");
    return;
  }

  const startMarker = L.marker(startCoords).addTo(map).bindPopup(`<b>Origin: ${origin}</b>`);
  const endMarker = L.marker(endCoords).addTo(map).bindPopup(`<b>Destination: ${destination}</b>`);

  const routeLine = L.polyline([startCoords, endCoords], {
    color: modeColors[mode] || '#3B82F6',
    weight: 4,
    opacity: 0.8,
    dashArray: '5,5'
  }).addTo(map);

  const group = new L.featureGroup([startMarker, endMarker, routeLine]);
  map.fitBounds(group.getBounds().pad(0.5));
}

// Add legend to the map
const legend = L.control({position: 'bottomright'});
legend.onAdd = function(map) {
  const div = L.DomUtil.create('div', 'info legend bg-white p-3 rounded shadow-lg');
  const modes = Object.keys(modeColors);
  let labels = '';
  modes.forEach(mode => {
    labels += `<div class="flex items-center gap-2 mb-1">
                 <span style="background:${modeColors[mode]}; width:20px; height:10px; display:inline-block"></span>
                 ${mode}
               </div>`;
  });
  div.innerHTML = `<h4 class="font-bold mb-2">Transport Modes</h4>` + labels;
  return div;
};
legend.addTo(map);

// Charts setup
const chartOptions={responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'top'}}};

const odCtx=document.getElementById('odMatrixChart').getContext('2d');
const odMatrixChart=new Chart(odCtx,{
  type:'bar',
  data:{labels:['Route A','Route B','Route C','Route D'],
    datasets:[
      {label:'Car',data:[0,0,0,0],backgroundColor:'#3B82F6'},
      {label:'Bus',data:[0,0,0,0],backgroundColor:'#F59E0B'},
      {label:'Train',data:[0,0,0,0],backgroundColor:'#10B981'},
      {label:'Bicycle',data:[0,0,0,0],backgroundColor:'#8B5CF6'},
      {label:'Walk',data:[0,0,0,0],backgroundColor:'#EF4444'}
    ]
  },
  options:chartOptions
});

const peakCtx=document.getElementById('peakFlowChart').getContext('2d');
const peakFlowChart=new Chart(peakCtx,{
  type:'line',
  data:{
    labels:['6AM','9AM','12PM','3PM','6PM','9PM'],
    datasets:[
      {label:'Morning',data:[0,0,0,0,0,0],borderColor:'#3B82F6',backgroundColor:'rgba(59,130,246,0.2)',tension:0.4,fill:true},
      {label:'Evening',data:[0,0,0,0,0,0],borderColor:'#10B981',backgroundColor:'rgba(16,185,129,0.2)',tension:0.4,fill:true}
    ]
  },
  options:chartOptions
});

// FAB scroll
fab.addEventListener('click',()=>{setCurrentDateTime(); tripForm.scrollIntoView({behavior:'smooth'});});

// Start Journey scroll
startBtn.addEventListener('click',()=>{setCurrentDateTime(); tripForm.scrollIntoView({behavior:'smooth'});});

// Trip submission
tripForm.addEventListener('submit',async e=>{
  e.preventDefault();
  const origin=document.getElementById('origin').value;
  const destination=document.getElementById('destination').value;
  const mode=document.getElementById('mode').value;
  const companions=document.getElementById('companions').value;
  const datetime=datetimeInput.value;

  // Add trip log card
  const card=document.createElement('div');
  card.className='bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg shadow-lg hover:scale-105 transform transition animate-fade-in';
  card.innerHTML=`<h3 class="font-semibold text-lg">${origin} → ${destination}</h3>
    <p><strong>Mode:</strong> ${mode}</p>
    <p><strong>Companions:</strong> ${companions || 'None'}</p>
    <p><strong>Date & Time:</strong> ${datetime}</p>`;
  tripLogs.prepend(card);

  totalTrips+=1;
  totalTripsEl.textContent=totalTrips;

  // Update OD matrix randomly
  const routeIndex=Math.floor(Math.random()*4);
  const dataset=odMatrixChart.data.datasets.find(ds=>ds.label===mode);
  if(dataset) dataset.data[routeIndex]+=1;
  odMatrixChart.update();

  // Update peak-hour flow
  const hour=new Date(datetime).getHours();
  let timeLabel='';
  if(hour<9) timeLabel='6AM';
  else if(hour<12) timeLabel='9AM';
  else if(hour<15) timeLabel='12PM';
  else if(hour<18) timeLabel='3PM';
  else if(hour<21) timeLabel='6PM';
  else timeLabel='9PM';
  const idx=peakFlowChart.data.labels.indexOf(timeLabel);
  if(idx!==-1){
    peakFlowChart.data.datasets[0].data[idx]+=1;
    peakFlowChart.data.datasets[1].data[idx]+=1;
    peakFlowChart.update();
  }

  await addTripMarker(origin,destination,mode);

  // ---------------- Save trip to Firebase ----------------
  const tripData = {origin,destination,mode,companions,datetime};
  db.ref('trips').push(tripData);

  tripForm.reset();
  setCurrentDateTime();
});

// ---------------- Load trips from Firebase on page load ----------------
db.ref('trips').on('value', snapshot => {
  const trips = snapshot.val();
  tripLogs.innerHTML = '';
  totalTrips = 0;

  if(trips){
    Object.values(trips).forEach(async trip=>{
      totalTrips++;
      totalTripsEl.textContent=totalTrips;

      const card=document.createElement('div');
      card.className='bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg shadow-lg hover:scale-105 transform transition animate-fade-in';
      card.innerHTML=`<h3 class="font-semibold text-lg">${trip.origin} → ${trip.destination}</h3>
        <p><strong>Mode:</strong> ${trip.mode}</p>
        <p><strong>Companions:</strong> ${trip.companions || 'None'}</p>
        <p><strong>Date & Time:</strong> ${trip.datetime}</p>`;
      tripLogs.prepend(card);

      await addTripMarker(trip.origin,trip.destination,trip.mode);
    });
  }
});

// ---------------- Clear All Trips ----------------
const clearBtn = document.getElementById('clearTrips');
clearBtn.addEventListener('click', () => {
  tripLogs.innerHTML='';
  totalTrips=0;
  totalTripsEl.textContent=totalTrips;

  odMatrixChart.data.datasets.forEach(ds=>ds.data=[0,0,0,0]);
  odMatrixChart.update();

  peakFlowChart.data.datasets.forEach(ds=>ds.data=[0,0,0,0,0,0]);
  peakFlowChart.update();

  map.eachLayer(layer => {
    if(!(layer instanceof L.TileLayer) && !(layer instanceof L.Control)){
      map.removeLayer(layer);
    }
  });

  // ---------------- Remove trips from Firebase ----------------
  db.ref('trips').remove();
});
