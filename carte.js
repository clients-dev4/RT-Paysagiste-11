/* Carte interactive de la zone d'intervention (page d'accueil).
   Leaflet n'est chargé qu'à l'approche de la carte, pour ne pas ralentir la page. */
(function () {
    var CENTRE = [43.13, 2.45];
    var ZOOM = 9;
    var COULEUR = '#487613';
    var COULEUR_CLAIRE = '#5f8f2a';
    var CITIES = [
        { name: "Lézignan-Corbières", lat: 43.2003, lon: 2.7575, radius: 20000 },
        { name: "Carcassonne", lat: 43.2130, lon: 2.3491, radius: 20000 },
        { name: "Narbonne", lat: 43.1837, lon: 3.0041, radius: 20000 },
        { name: "Castelnaudary", lat: 43.3183, lon: 1.9542, radius: 18000 },
        { name: "Limoux", lat: 43.0553, lon: 2.2186, radius: 18000 },
        { name: "Port-la-Nouvelle", lat: 43.0197, lon: 3.0436, radius: 12000 },
        { name: "Quillan", lat: 42.8752, lon: 2.1820, radius: 12000 },
        { name: "Sigean", lat: 43.0283, lon: 2.9781, radius: 12000 },
        { name: "Trèbes", lat: 43.2108, lon: 2.4417, radius: 12000 },
        { name: "Gruissan", lat: 43.1075, lon: 3.0861, radius: 12000 }
    ];

    // distance en mètres entre deux villes (formule de haversine)
    function distance(a, b) {
        var R = 6371000, rad = Math.PI / 180;
        var dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
        var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
    }

    function citiesInRadius(center) {
        return CITIES.filter(function (c) {
            return c.name !== center.name && distance(center, c) <= center.radius;
        }).map(function (c) { return c.name; });
    }

    function initCarte() {
        var map = L.map('intervention-map', {
            center: CENTRE,
            zoom: ZOOM,
            zoomControl: true,
            scrollWheelZoom: false
        });

        L.tileLayer('https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            maxZoom: 19
        }).addTo(map);

        var cityData = {};
        var badgesList = document.getElementById('city-badges-list');
        var resetBtn = document.getElementById('reset-map-btn');
        var sectorInfo = document.getElementById('sector-info');

        CITIES.forEach(function (city) {
            var marker = L.marker([city.lat, city.lon], {
                title: city.name,
                icon: L.divIcon({
                    className: 'pulsing-marker',
                    html: '<div class="pulse-ring"></div><div class="pulse-dot"></div>',
                    iconSize: [30, 30],
                    iconAnchor: [15, 15]
                })
            }).addTo(map);

            var circle = L.circle([city.lat, city.lon], {
                color: COULEUR,
                fillColor: COULEUR_CLAIRE,
                fillOpacity: 0.2,
                radius: city.radius,
                weight: 3
            });

            cityData[city.name] = { city: city, circle: circle };
            marker.on('click', function () { selectCity(city.name, false); });

            var li = document.createElement('li');
            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'city-badge';
            button.textContent = city.name;
            button.dataset.city = city.name;
            button.setAttribute('aria-pressed', 'false');
            button.addEventListener('click', function () { selectCity(city.name, true); });
            li.appendChild(button);
            badgesList.appendChild(li);
        });

        function clearCircles() {
            Object.keys(cityData).forEach(function (name) {
                var circle = cityData[name].circle;
                if (map.hasLayer(circle)) map.removeLayer(circle);
            });
        }

        function markBadges(cityName) {
            document.querySelectorAll('.city-badge').forEach(function (badge) {
                var on = badge.dataset.city === cityName;
                badge.classList.toggle('active', on);
                badge.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
        }

        function selectCity(cityName, shouldZoom) {
            var data = cityData[cityName];
            if (!data) return;
            clearCircles();
            data.circle.addTo(map);

            if (shouldZoom) {
                map.flyTo([data.city.lat, data.city.lon], data.city.radius >= 15000 ? 9 : 10, { duration: 0.6 });
            }

            markBadges(cityName);
            resetBtn.style.display = 'inline-block';

            document.getElementById('sector-city-name').textContent = data.city.name;
            document.getElementById('sector-radius').textContent = '📍 ' + (data.city.radius / 1000).toFixed(0) + ' km';

            var list = document.getElementById('sector-cities');
            list.innerHTML = '';
            var nearby = citiesInRadius(data.city);
            (nearby.length ? nearby : ['Zone principale']).forEach(function (name) {
                var span = document.createElement('span');
                span.className = 'sector-city-tag';
                span.textContent = name;
                list.appendChild(span);
            });
            sectorInfo.style.display = 'block';
        }

        function resetSelection() {
            clearCircles();
            map.flyTo(CENTRE, ZOOM, { duration: 0.6 });
            markBadges(null);
            sectorInfo.style.display = 'none';
            resetBtn.style.display = 'none';
        }
        resetBtn.addEventListener('click', resetSelection);

        // apparition en fondu de la carte
        var wrapper = document.querySelector('.intervention-map-wrapper');
        if (!('IntersectionObserver' in window)) { wrapper.classList.add('visible'); return; }
        var appear = new IntersectionObserver(function (entries) {
            if (entries[0].isIntersecting) {
                wrapper.classList.add('visible');
                appear.disconnect();
            }
        }, { threshold: 0.2 });
        appear.observe(wrapper);
    }

    function chargerLeaflet() {
        var css = document.createElement('link');
        css.rel = 'stylesheet';
        css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(css);
        var js = document.createElement('script');
        js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        js.onload = initCarte;
        js.onerror = function () {
            // sans Leaflet, on masque le bloc carte plutôt que de laisser un cadre vide
            var bloc = document.querySelector('.carte-zone');
            if (bloc) bloc.style.display = 'none';
        };
        document.head.appendChild(js);
    }

    document.addEventListener('DOMContentLoaded', function () {
        var el = document.getElementById('intervention-map');
        if (!el) return;
        if (!('IntersectionObserver' in window)) { chargerLeaflet(); return; }
        var approche = new IntersectionObserver(function (entries) {
            if (entries[0].isIntersecting) {
                approche.disconnect();
                chargerLeaflet();
            }
        }, { rootMargin: '300px' });
        approche.observe(el);
    });
})();
