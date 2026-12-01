
const API_KEY = "a474a976f936ad757eff846f84f52d61";


const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");

const loader = document.getElementById("loader");
const weatherContent = document.getElementById("weatherContent");
const errorMessage = document.getElementById("errorMessage");

// Search button event
searchBtn.addEventListener("click", () => {
    const city = cityInput.value.trim();

    if (city) {
        getWeather(city);
    } else {
        showError("Please enter a city name.");
    }
});

// Search using Enter key
cityInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        searchBtn.click();
    }
});

// Main weather function
async function getWeather(city) {

    showLoading();

    try {
        // Current weather API
        const currentURL =
            `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;

        // 5-day forecast API
        const forecastURL =
            `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;

        // Fetch both APIs simultaneously
        const [currentResponse, forecastResponse] = await Promise.all([
            fetch(currentURL),
            fetch(forecastURL)
        ]);

        const currentData = await currentResponse.json();
        const forecastData = await forecastResponse.json();

        // Check API errors
        if (!currentResponse.ok || !forecastResponse.ok) {
            throw new Error(
                currentData.message ||
                forecastData.message ||
                "Unable to fetch weather data."
            );
        }

        // Display weather information
        displayCurrentWeather(currentData);

        // Display forecast
        displayForecast(forecastData);

        weatherContent.classList.remove("hidden");
        errorMessage.textContent = "";

    } catch (error) {

        weatherContent.classList.add("hidden");
        showError(
            error.message === "city not found"
                ? "City not found. Please enter a valid city name."
                : error.message
        );

    } finally {
        hideLoading();
    }
}

// Display current weather
function displayCurrentWeather(data) {

    document.getElementById("cityName").textContent =
        `${data.name}, ${data.sys.country}`;

    document.getElementById("temperature").textContent =
        `${Math.round(data.main.temp)}°C`;

    document.getElementById("weatherDescription").textContent =
        data.weather[0].description;

    document.getElementById("humidity").textContent =
        `${data.main.humidity}%`;

    document.getElementById("wind").textContent =
        `${data.wind.speed} m/s`;

    document.getElementById("pressure").textContent =
        `${data.main.pressure} hPa`;

    // Weather icon
    const iconCode = data.weather[0].icon;

    document.getElementById("weatherIcon").src =
        `https://openweathermap.org/img/wn/${iconCode}@2x.png`;

    // Current date in the searched city's timezone
    const cityDate = new Date(
        (data.dt + data.timezone) * 1000
    );

    document.getElementById("date").textContent =
        cityDate.toLocaleDateString("en-US", {
            weekday: "long",
            day: "numeric",
            month: "long",
            timeZone: "UTC"
        });

    // Change background dynamically
    changeBackground(data);
}

// Dynamic background
function changeBackground(data) {

    const weather = data.weather[0].main.toLowerCase();

    const cityTime = data.dt + data.timezone;

    const sunrise = data.sys.sunrise + data.timezone;
    const sunset = data.sys.sunset + data.timezone;

    const isNight =
        cityTime < sunrise || cityTime > sunset;

    if (isNight) {

        document.body.style.background =
            "linear-gradient(135deg, #141e30, #243b55)";

    } else if (
        weather.includes("rain") ||
        weather.includes("drizzle") ||
        weather.includes("thunderstorm")
    ) {

        document.body.style.background =
            "linear-gradient(135deg, #373b44, #4286f4)";

    } else if (weather.includes("cloud")) {

        document.body.style.background =
            "linear-gradient(135deg, #606c88, #3f4c6b)";

    } else if (weather.includes("clear")) {

        document.body.style.background =
            "linear-gradient(135deg, #f7971e, #ffd200)";

    } else {

        document.body.style.background =
            "linear-gradient(135deg, #1e3c72, #2a5298)";
    }
}

// Display 5-day forecast
function displayForecast(data) {

    const forecastContainer =
        document.getElementById("forecastContainer");

    forecastContainer.innerHTML = "";

    const timezone = data.city.timezone;

    // Group forecast entries by local calendar date
    const groupedForecast = {};

    data.list.forEach(item => {

        const localDate = new Date(
            (item.dt + timezone) * 1000
        );

        const year = localDate.getUTCFullYear();
        const month = String(
            localDate.getUTCMonth() + 1
        ).padStart(2, "0");

        const day = String(
            localDate.getUTCDate()
        ).padStart(2, "0");

        const dateKey = `${year}-${month}-${day}`;

        if (!groupedForecast[dateKey]) {
            groupedForecast[dateKey] = [];
        }

        groupedForecast[dateKey].push(item);
    });

    // Select the forecast closest to 12 PM for each day
    const dailyForecast = Object.values(groupedForecast)
        .map(dayItems => {

            return dayItems.reduce((closest, item) => {

                const hour = new Date(
                    (item.dt + timezone) * 1000
                ).getUTCHours();

                const closestHour = new Date(
                    (closest.dt + timezone) * 1000
                ).getUTCHours();

                return Math.abs(hour - 12) <
                    Math.abs(closestHour - 12)
                    ? item
                    : closest;

            });

        })
        .slice(0, 5);

    // Generate forecast cards using map()
    const forecastHTML = dailyForecast.map(item => {

        const date = new Date(
            (item.dt + timezone) * 1000
        );

        const day = date.toLocaleDateString("en-US", {
            weekday: "short",
            timeZone: "UTC"
        });

        const icon = item.weather[0].icon;

        return `
            <div class="forecast-card">

                <h3>${day}</h3>

                <img
                    src="https://openweathermap.org/img/wn/${icon}@2x.png"
                    alt="${item.weather[0].description}"
                >

                <h3>${Math.round(item.main.temp)}°C</h3>

                <p>${item.weather[0].description}</p>

            </div>
        `;

    }).join("");

    forecastContainer.innerHTML = forecastHTML;
}

// Loading spinner
function showLoading() {

    loader.classList.remove("hidden");
    weatherContent.classList.add("hidden");

    errorMessage.textContent = "";
}

// Hide loading spinner
function hideLoading() {

    loader.classList.add("hidden");
}

// Display errors
function showError(message) {

    errorMessage.textContent = message;
}
