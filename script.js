const API_KEY = '837caf925275d1fe081a80b115d9ca72'; 
const CITY = 'Kyiv'; 
const CITY_NAME_DISPLAY = 'Київ'; 
const API_URL = `https://api.openweathermap.org/data/2.5/weather?q=${CITY}&appid=${API_KEY}&units=metric&lang=uk`;

const CACHE_KEY = 'weatherData';
const CACHE_TIMESTAMP_KEY = 'weatherTimestamp';
const CACHE_DURATION_MS = 2 * 60 * 60 * 1000; // 2 години

// Елементи DOM
const weatherContainer = document.getElementById('weatherContainer');
const messageArea = document.getElementById('messageArea');
const refreshButton = document.getElementById('refreshButton');

// ФУНКЦІЇ РЕНДЕРИНГУ
/**
 * Відображає прогноз погоди в HTML.
 * @param {object} data - Об'єкт даних погоди.
 */
function renderWeather(data) {
    const temp = Math.round(data.main.temp);
    const description = data.weather[0].description.charAt(0).toUpperCase() + data.weather[0].description.slice(1);
    const iconCode = data.weather[0].icon;
    const iconUrl = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
    
    weatherContainer.innerHTML = `
        <h2>Погода ${CITY_NAME_DISPLAY}</h2>
        <img src="${iconUrl}" alt="${description}" class="weather-icon">
        <div class="temp">${temp}°C</div>
        <div class="description">${description}</div>
        <p>Відчувається як: ${Math.round(data.main.feels_like)}°C</p>
        <p>Вологість: ${data.main.humidity}%</p>
    `;
}

/**
 * Відображає повідомлення про джерело даних.
 * @param {boolean} fromCache - Чи були дані взяті з кешу.
 * @param {string} timestamp - Час останнього оновлення.
 */
function displayMessage(fromCache, timestamp) {
    const dateString = timestamp ? new Date(parseInt(timestamp)).toLocaleString('uk-UA') : new Date().toLocaleString('uk-UA');
    
    if (fromCache) {
        messageArea.innerHTML = `Дані з LocalStorage. Оновлено: ${dateString}<br>Наступне оновлення API доступне через 2 години`;
    } else {
        messageArea.innerHTML = `Дані успішно отримано з OpenWeatherMap API. Час запиту: ${new Date().toLocaleString('uk-UA')}.`;
    }
}

// ОСНОВНА ЛОГІКА
/**
 * Основна функція, яка керує логікою кешування та API-запиту.
 * @param {boolean} ignoreCache - Примусово ігнорувати кеш.
 */
async function loadWeather(ignoreCache = false) {
    const cachedData = localStorage.getItem(CACHE_KEY);
    const cachedTimestamp = localStorage.getItem(CACHE_TIMESTAMP_KEY);
    const timeElapsed = cachedTimestamp ? Date.now() - parseInt(cachedTimestamp) : CACHE_DURATION_MS;
    
    let weatherData = null;

    // 1. ПЕРЕВІРКА КЕШУ
    if (cachedData && !ignoreCache && timeElapsed < CACHE_DURATION_MS) {
        // Кеш свіжий
        weatherData = JSON.parse(cachedData);
        renderWeather(weatherData);
        displayMessage(true, cachedTimestamp);
        return;
    }
    
    // 2. ЗАПИТ ДО API
    weatherContainer.innerHTML = `<p>Завантаження нових даних з API...</p>`;
    
    try {
        const response = await fetch(API_URL);
        
        if (!response.ok) {
            // Якщо є застарілий кеш, відображаємо його при помилці API
            if (cachedData) {
                weatherData = JSON.parse(cachedData);
                renderWeather(weatherData);
                messageArea.innerHTML = `⚠️ Помилка (HTTP ${response.status}). Відображено старі дані від ${new Date(parseInt(cachedTimestamp)).toLocaleTimeString('uk-UA')}.`;
                return;
            }
            throw new Error(`Помилка API: ${response.status}. Не вдалося отримати прогноз.`);
        }
        
        // 3. ЗБЕРЕЖЕННЯ І РЕНДЕРИНГ СВІЖИХ ДАНИХ
        weatherData = await response.json();
        const newTimestamp = Date.now().toString();

        localStorage.setItem(CACHE_KEY, JSON.stringify(weatherData));
        localStorage.setItem(CACHE_TIMESTAMP_KEY, newTimestamp);
        
        renderWeather(weatherData);
        displayMessage(false, newTimestamp); 
        
    } catch (error) {
        console.error("Помилка:", error);
        weatherContainer.innerHTML = `<p>❌ Помилка: ${error.message}</p>`;
        messageArea.innerHTML = '';
    }
}

// ІНІЦІАЛІЗАЦІЯ
document.addEventListener('DOMContentLoaded', () => {
    // 1. Завантажуємо прогноз при відкритті сторінки
    loadWeather();
    
    // 2. Додаємо обробник для кнопки примусового оновлення
    refreshButton.addEventListener('click', () => {
        loadWeather(true); // Примусове оновлення (ignoreCache = true)
    });
});