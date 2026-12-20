(function () {
    'use strict';

    const PetApp = window.PetApp = window.PetApp || {};

    PetApp.weather = {
        data: null,
        lastFetch: 0,
        fetching: false,
        location: null,

        fetchWithTimeout: async function (url, timeout = 5000) {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), timeout);
            try {
                const res = await fetch(url, { signal: controller.signal });
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return await res.json();
            } finally {
                clearTimeout(timer);
            }
        },

        getLocation: async function () {
            const sources = [
                {
                    url: 'https://ipapi.co/json/',
                    parse: d => ({ lat: d.latitude, lon: d.longitude, city: d.city })
                },
                {
                    url: 'https://ipwho.is/',
                    parse: d => ({ lat: d.latitude, lon: d.longitude, city: d.city })
                },
                {
                    url: 'https://freeipapi.com/api/json',
                    parse: d => ({ lat: d.latitude, lon: d.longitude, city: d.cityName })
                }
            ];

            for (const src of sources) {
                try {
                    const d = await this.fetchWithTimeout(src.url);
                    const loc = src.parse(d);
                    if (loc && typeof loc.lat === 'number' && typeof loc.lon === 'number') {
                        this.location = loc;
                        return loc;
                    }
                } catch (e) {
                    console.warn('[weather] location source failed:', src.url, e.message);
                }
            }
            this.location = null;
            return null;
        },

        mapWeatherCode: function (code) {
            if (code === 0) return { key: 'sunny', zh: '晴', en: 'Clear' };
            if (code >= 1 && code <= 3) return { key: 'cloudy', zh: '多云', en: 'Cloudy' };
            if (code === 45 || code === 48) return { key: 'foggy', zh: '雾', en: 'Foggy' };
            if (code >= 51 && code <= 67) return { key: 'rainy', zh: '雨', en: 'Rain' };
            if (code >= 71 && code <= 77) return { key: 'snowy', zh: '雪', en: 'Snow' };
            if (code >= 80 && code <= 82) return { key: 'rainy', zh: '阵雨', en: 'Showers' };
            if (code >= 95 && code <= 99) return { key: 'storm', zh: '雷暴', en: 'Thunderstorm' };
            return { key: 'cloudy', zh: '多云', en: 'Cloudy' };
        },

        fetchWeatherByLatLon: async function (lat, lon) {
            const sources = [
                {
                    url: `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code`,
                    parse: d => {
                        const c = d.current;
                        const w = this.mapWeatherCode(c.weather_code);
                        return {
                            temp: Math.round(c.temperature_2m),
                            code: c.weather_code,
                            key: w.key,
                            zh: w.zh,
                            en: w.en
                        };
                    }
                },
                {
                    url: `https://wttr.in/${lat},${lon}?format=j1`,
                    parse: d => {
                        const cur = d.current_condition && d.current_condition[0];
                        if (!cur) return null;
                        const temp = parseInt(cur.temp_C, 10);
                        const desc = cur.weatherDesc && cur.weatherDesc[0] && cur.weatherDesc[0].value || '';
                        const key = /rain/i.test(desc) ? 'rainy'
                            : /snow/i.test(desc) ? 'snowy'
                            : /fog|mist/i.test(desc) ? 'foggy'
                            : /thunder/i.test(desc) ? 'storm'
                            : /cloud|overcast/i.test(desc) ? 'cloudy'
                            : 'sunny';
                        return {
                            temp,
                            code: -1,
                            key,
                            zh: desc || key,
                            en: desc || key
                        };
                    }
                }
            ];

            for (const src of sources) {
                try {
                    const d = await this.fetchWithTimeout(src.url);
                    const w = src.parse(d);
                    if (w && typeof w.temp === 'number') {
                        return w;
                    }
                } catch (e) {
                    console.warn('[weather] weather source failed:', src.url, e.message);
                }
            }
            return null;
        },

        fetchWeatherByCity: async function (city) {
            const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=zh`;
            try {
                const gd = await this.fetchWithTimeout(geoUrl);
                const r = gd.results && gd.results[0];
                if (r) {
                    return await this.fetchWeatherByLatLon(r.latitude, r.longitude);
                }
            } catch (e) {
                console.warn('[weather] city geocoding failed:', e.message);
            }
            return null;
        },

        refresh: async function () {
            if (this.fetching) return;
            const cfg = PetApp.state.config.weather || {};
            if (!cfg.enabled) {
                this.data = null;
                PetApp.state.diag.weather = PetApp.currentLang === 'zh' ? '已禁用' : 'Disabled';
                return;
            }

            this.fetching = true;
            try {
                let weather = null;
                let cityName = '';

                if (cfg.city && cfg.city.trim()) {
                    weather = await this.fetchWeatherByCity(cfg.city.trim());
                    cityName = cfg.city.trim();
                    if (!weather) {
                        const loc = await this.getLocation();
                        if (loc) {
                            weather = await this.fetchWeatherByLatLon(loc.lat, loc.lon);
                            cityName = loc.city || '';
                        }
                    }
                } else {
                    const loc = await this.getLocation();
                    if (loc) {
                        weather = await this.fetchWeatherByLatLon(loc.lat, loc.lon);
                        cityName = loc.city || '';
                    }
                }

                if (weather) {
                    weather.city = cityName;
                    weather.timestamp = Date.now();
                    this.data = weather;
                    this.lastFetch = Date.now();
                    PetApp.state.diag.weather =
                        `${PetApp.currentLang === 'zh' ? weather.zh : weather.en}, ${weather.temp}°C ${cityName ? '@' + cityName : ''}`;
                } else {
                    this.data = null;
                    PetApp.state.diag.weather = PetApp.currentLang === 'zh' ? '获取失败' : 'Failed';
                }
            } catch (e) {
                console.warn('[weather] refresh failed:', e.message);
                this.data = null;
                PetApp.state.diag.weather = PetApp.currentLang === 'zh' ? '出错' : 'Error';
            } finally {
                this.fetching = false;
            }
        },

        startAutoRefresh: function () {
            const cfg = PetApp.state.config.weather || {};
            const intervalMin = Math.max(5, cfg.interval || 30);
            if (this._timer) clearInterval(this._timer);
            this._timer = setInterval(() => {
                this.refresh();
            }, intervalMin * 60 * 1000);
            this.refresh();
        },

        getText: function (key) {
            const lang = PetApp.currentLang;
            if (!this.data) return null;
            if (key === 'weather') return lang === 'zh' ? this.data.zh : this.data.en;
            if (key === 'temp') return this.data.temp;
            if (key === 'city') return this.data.city || '';
            if (key === 'key') return this.data.key;
            return null;
        },

        hasData: function () {
            return !!this.data;
        }
    };
})();