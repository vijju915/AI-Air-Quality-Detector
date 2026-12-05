
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");

const message = document.getElementById("message");

// Search city when button is clicked
searchBtn.addEventListener("click", getAirQuality);

// Also search when Enter is pressed
cityInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        getAirQuality();
    }
});

// Get city location
async function getAirQuality() {

    const city = cityInput.value.trim();

    if (!city) {
        message.textContent = "Please enter a city name.";
        return;
    }

    message.textContent = "Loading air quality data...";
    searchBtn.disabled = true;

    try {

        // Step 1: Get city coordinates
        const geoURL =
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

        const geoResponse = await fetch(geoURL);

        if (!geoResponse.ok) {
            throw new Error("Unable to find city.");
        }

        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            throw new Error("City not found. Try another city.");
        }

        const location = geoData.results[0];

        const latitude = location.latitude;
        const longitude = location.longitude;

        // Step 2: Get air quality data
        const airURL =
            `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone,us_aqi`;

        // Step 3: Get weather data
        const weatherURL =
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m`;

        const [airResponse, weatherResponse] = await Promise.all([
            fetch(airURL),
            fetch(weatherURL)
        ]);

        if (!airResponse.ok || !weatherResponse.ok) {
            throw new Error("Unable to fetch environmental data.");
        }

        const airData = await airResponse.json();
        const weatherData = await weatherResponse.json();

        const air = airData.current;
        const weather = weatherData.current;

        if (!air || air.us_aqi == null) {
            throw new Error("Air quality data is unavailable.");
        }

        // Step 4: Display results
        displayData(
            location.name,
            air,
            weather
        );

        message.textContent =
            "Air quality data loaded successfully.";

    } catch (error) {

        message.textContent = error.message;

        document.getElementById("aqiStatus").textContent =
            "Data unavailable";

    } finally {

        searchBtn.disabled = false;

    }
}


// Display air quality information
function displayData(city, air, weather) {

    const aqi = Math.round(air.us_aqi);

    document.getElementById("cityName").textContent =
        "City: " + city;

    document.getElementById("aqiValue").textContent = aqi;

    document.getElementById("pm25").textContent =
        air.pm2_5 + " µg/m³";

    document.getElementById("pm10").textContent =
        air.pm10 + " µg/m³";

    document.getElementById("co").textContent =
        air.carbon_monoxide + " µg/m³";

    document.getElementById("no2").textContent =
        air.nitrogen_dioxide + " µg/m³";

    document.getElementById("ozone").textContent =
        air.ozone + " µg/m³";

    document.getElementById("temperature").textContent =
        weather.temperature_2m + " °C";

    document.getElementById("humidity").textContent =
        weather.relative_humidity_2m + " %";

    // Get AQI category
    updateAQIStatus(aqi);
}


// Classify AQI and provide recommendations
function updateAQIStatus(aqi) {

    const status = document.getElementById("aqiStatus");
    const advice = document.getElementById("healthAdvice");
    const aqiValue = document.getElementById("aqiValue");

    let category;
    let recommendation;
    let color;

    if (aqi <= 50) {

        category = "Good";
        recommendation =
            "Air quality is satisfactory. Enjoy your outdoor activities.";
        color = "#16834b";

    } else if (aqi <= 100) {

        category = "Moderate";
        recommendation =
            "Air quality is acceptable. Unusually sensitive people should consider reducing prolonged outdoor activity.";
        color = "#b59b00";

    } else if (aqi <= 150) {

        category = "Unhealthy for Sensitive Groups";
        recommendation =
            "Children, older adults and people with respiratory conditions should reduce prolonged outdoor activity.";
        color = "#e58a20";

    } else if (aqi <= 200) {

        category = "Unhealthy";
        recommendation =
            "Everyone may experience health effects. Reduce outdoor activity and consider wearing a suitable mask.";
        color = "#d94343";

    } else if (aqi <= 300) {

        category = "Very Unhealthy";
        recommendation =
            "Avoid outdoor activities as much as possible. Keep windows closed when outdoor air is polluted.";
        color = "#9b59b6";

    } else {

        category = "Hazardous";
        recommendation =
            "Health alert! Avoid outdoor exposure and follow local health authority guidance.";
        color = "#8e3030";

    }

    status.textContent = category;
    advice.textContent = recommendation;

    status.style.color = color;
    aqiValue.style.color = color;
}
