let selectedShelter=null;
let dangerZone;
let lat;
let lon;
var map = L.map('map').setView([20.5937, 78.9629], 5);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
attribution: '© OpenStreetMap contributors'
}).addTo(map);
navigator.geolocation.getCurrentPosition(function(position){
lat = position.coords.latitude;
lon = position.coords.longitude;

map.setView([lat, lon], 13);

L.marker([lat, lon]).addTo(map)
.bindPopup("You are here")
.openPopup();

});

async function analyzeRisk(){

document.getElementById("result").innerText = "Analyzing crisis risk...";

setTimeout(function(){

let levels = ["Low","Moderate","High"];
let riskLevel = levels[Math.floor(Math.random()*levels.length)];;

let advice = "Safety Advice:\n" +
"• Stay indoors if possible\n" +
"• Avoid flooded or damaged roads\n" +
"• Keep emergency contacts ready\n" +
"• Carry water and first-aid supplies";

let color = "orange";
let radius = 3500;

if(riskLevel === "High"){
color = "red";
radius = 5000;
}

if(riskLevel === "Low"){
color = "green";
radius = 2000;
}

if(dangerZone){
map.removeLayer(dangerZone);
}

dangerZone = L.circle([lat, lon],{
color: color,
fillColor: color,
fillOpacity: 0.3,
radius: radius
}).addTo(map).bindPopup("AI Risk Zone: " + riskLevel);

let grow = true;

setInterval(function(){

if(!dangerZone) return;

let r = dangerZone.getRadius();

if(grow){
r += 200;
}else{
r -= 200;
}

if(r > radius + 800) grow = false;
if(r < radius - 800) grow = true;

dangerZone.setRadius(r);

},300);

document.getElementById("result").innerText =
"Risk Level: " + riskLevel + "\n\n" + advice;

},1500);

}
function addRiskZones(){

L.circle([28.7041,77.1025],{
color:'red',
fillColor:'#f03',
fillOpacity:0.5,
radius:50000
}).addTo(map).bindPopup("Flood Risk Zone");

L.circle([19.0760,72.8777],{
color:'orange',
fillColor:'#f90',
fillOpacity:0.5,
radius:40000
}).addTo(map).bindPopup("Earthquake Risk Zone");

L.circle([22.5726,88.3639],{
color:'yellow',
fillColor:'#ff0',
fillOpacity:0.5,
radius:30000
}).addTo(map).bindPopup("Fire Risk Zone");

}
addRiskZones();

async function findShelters(){

let query = `
[out:json];
(
node["amenity"="hospital"](around:25000,${lat},${lon});
node["amenity"="police"](around:25000,${lat},${lon});
node["amenity"="pharmacy"](around:25000,${lat},${lon});
);
out;
`;

let url = "https://overpass-api.de/api/interpreter?data="+encodeURIComponent(query);

let response = await fetch(url);
let data = await response.json();

/* ADD YOUR CODE RIGHT HERE */

if(data.elements.length === 0){

alert("No real shelters found nearby. Showing demo shelters.");

let demoShelters = [
{lat: lat+0.02, lon: lon+0.02, name:"Hospital"},
{lat: lat-0.02, lon: lon+0.01, name:"Police Station"},
{lat: lat+0.01, lon: lon-0.02, name:"Medical Store"}
];

demoShelters.forEach(function(place){

let marker = L.marker([place.lat, place.lon]).addTo(map);

marker.bindPopup(
"<b>"+place.name+"</b><br><button onclick='selectShelter("+place.lat+","+place.lon+")'>Select Shelter</button>"
);

});

return;
}

/* REAL SHELTERS CODE CONTINUES BELOW */

data.elements.forEach(function(place){

let name = place.tags.name || "Emergency Shelter";

let marker = L.marker([place.lat, place.lon]).addTo(map);

marker.bindPopup(
"<b>"+name+"</b><br><button onclick='selectShelter("+place.lat+","+place.lon+")'>Select Shelter</button>"
);

});

}

function findEvacuationRoute(){

if(!lat || !lon){
alert("Location not detected yet");
return;
}

if(!selectedShelter){
alert("Please select a shelter first.");
return;
}

L.Routing.control({
waypoints: [
L.latLng(lat, lon),
L.latLng(selectedShelter.lat, selectedShelter.lon)
],
routeWhileDragging:false
}).addTo(map);

}

function selectShelter(sLat, sLon){

selectedShelter = {lat:sLat, lon:sLon};

alert("Shelter selected. Now click Find Evacuation Route.");

}