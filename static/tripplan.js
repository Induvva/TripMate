document.addEventListener('DOMContentLoaded', function() {
    const tripForm = document.getElementById('tripForm');
    const itineraryResult = document.getElementById('itineraryResult');
    const outputDiv = document.getElementById('output');
    const loader = document.getElementById('loader');

    // Remove event listener for save itinerary form submission to allow normal form submission
    const saveItineraryForm = document.getElementById('saveItineraryForm');
    if (saveItineraryForm) {
        saveItineraryForm.addEventListener('submit', async function(event) {
            event.preventDefault();

            const formData = new FormData(saveItineraryForm);

            try {
                const response = await fetch(saveItineraryForm.action, {
                    method: 'POST',
                    body: formData,
                    credentials: 'same-origin'
                });

                const data = await response.json();
                if (data.success) {
                    alert('Itinerary saved successfully!');
                    window.location.href = data.redirect_url;
                } else {
                    alert('Failed to save itinerary. Please try again.');
                    console.error('Save itinerary response:', data);
                }
            } catch (error) {
                alert('An error occurred while saving the itinerary.');
                console.error('Error saving itinerary:', error);
            }
        });
    }

    if (tripForm) {
        tripForm.addEventListener('submit', async function(event) {
            event.preventDefault();

            // Collect multiple destinations
            const destinationFields = document.querySelectorAll('.destination-field');
            const destinations = [];
            destinationFields.forEach(field => {
                if (field.value.trim() !== '') {
                    destinations.push(field.value.trim());
                }
            });

            const from = tripForm.from_location.value.trim();
            const budget = tripForm.budget.value;
            const startDate = tripForm.startDate.value;
            const duration = parseInt(tripForm.duration.value);
            const travelType = tripForm.travelType.value;

            // Validation: Check if from and destinations are both in India (simple check)
            const fromLower = from.toLowerCase();
            const destinationsLower = destinations.map(d => d.toLowerCase());
            if (fromLower.includes('india') && destinationsLower.some(d => d.includes('india'))) {
                alert('From and Destinations cannot both be in India. Please choose different destinations.');
                return;
            }

            // Validation: Check startDate year is current year or later
            const currentYear = new Date().getFullYear();
            const startYear = new Date(startDate).getFullYear();
            if (startYear < currentYear) {
                alert('Start date year cannot be in the past.');
                return;
            }

            if (!from || destinations.length === 0 || !budget || !startDate || !duration || !travelType) {
                alert('Please fill in all fields.');
                return;
            }

            loader.style.display = 'block';
            itineraryResult.style.display = 'none';
            itineraryResult.classList.remove('show');

            try {
                const itineraryHTML = await generateItinerary(from, destinations, budget, startDate, duration, travelType);
                outputDiv.innerHTML = itineraryHTML;
                itineraryResult.style.display = 'block';
                itineraryResult.classList.add('show');

                // Show save itinerary form and download button
                if (saveItineraryForm) {
                    saveItineraryForm.style.display = 'block';
                    // Populate hidden inputs
                    document.getElementById('itinerary_content').value = itineraryHTML;

                    // Create simplified summary for savedHighlights
                    const summary = `
                        From: ${from}
                        Destinations: ${destinations.join(', ')}
                        Start Date: ${startDate}
                        Duration: ${duration} days
                        Budget: ${budget}
                        Travel Type: ${travelType}
                    `.trim();

                    document.getElementById('savedHighlights').value = summary;
                    document.getElementById('endDateHidden').value = calculateEndDate(startDate, duration);
                    document.getElementById('hiddenBudget').value = budget;
                    document.getElementById('from_location_hidden').value = from;
                    document.getElementById('travel_type_hidden').value = travelType;

                    // Set hidden inputs for destination, start_date, and duration dynamically
                    saveItineraryForm.querySelector('input[name="destination"]').value = destinations.join(', ');
                    saveItineraryForm.querySelector('input[name="start_date"]').value = startDate;
                    saveItineraryForm.querySelector('input[name="duration"]').value = duration;

                    // Debug logs for hidden inputs
                    console.log('Save Itinerary Form Hidden Inputs:');
                    console.log('itinerary_content:', document.getElementById('itinerary_content').value);
                    console.log('savedHighlights:', document.getElementById('savedHighlights').value);
                    console.log('endDateHidden:', document.getElementById('endDateHidden').value);
                    console.log('hiddenBudget:', document.getElementById('hiddenBudget').value);
                    console.log('from_location_hidden:', document.getElementById('from_location_hidden').value);
                    console.log('travel_type_hidden:', document.getElementById('travel_type_hidden').value);
                    console.log('destination:', saveItineraryForm.querySelector('input[name="destination"]').value);
                    console.log('start_date:', saveItineraryForm.querySelector('input[name="start_date"]').value);
                    console.log('duration:', saveItineraryForm.querySelector('input[name="duration"]').value);
                }
                const downloadBtn = document.getElementById('downloadBtn');
                if (downloadBtn) {
                    downloadBtn.style.display = 'inline-block';
                }
            } catch (error) {
                outputDiv.innerHTML = '<p>Failed to generate itinerary. Please try again later.</p>';
                console.error('Error generating itinerary:', error);
                itineraryResult.style.display = 'block';
                itineraryResult.classList.add('show');
            } finally {
                loader.style.display = 'none';
            }
        });
    }
});
document.addEventListener('DOMContentLoaded', function() {
    const addDestinationBtn = document.getElementById('addDestinationBtn');
    const destinationsContainer = document.getElementById('destinationsContainer');

    function removeDestination(button) {
        const destinationDiv = button.parentElement;
        if (destinationsContainer.children.length > 1) {
            destinationsContainer.removeChild(destinationDiv);
        } else {
            alert('At least one destination is required.');
        }
    }

    if (addDestinationBtn) {
        addDestinationBtn.addEventListener('click', () => {
            const newDestinationDiv = document.createElement('div');
            newDestinationDiv.classList.add('destination-input');

            const newInput = document.createElement('input');
            newInput.type = 'text';
            newInput.name = 'destinations';
            newInput.classList.add('destination-field');
            newInput.placeholder = 'Enter destination';
            newInput.required = true;

            const removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.classList.add('remove-destination');
            removeBtn.textContent = 'Remove';
            removeBtn.addEventListener('click', () => removeDestination(removeBtn));

            newDestinationDiv.appendChild(newInput);
            newDestinationDiv.appendChild(removeBtn);

            destinationsContainer.appendChild(newDestinationDiv);
        });
    }

    // Expose removeDestination function globally for inline onclick handlers
    window.removeDestination = removeDestination;
});

async function generateItinerary(from, destination, budget, startDate, duration, travelType) {
    console.log("Generating itinerary with parameters:", {from, destination, budget, startDate, duration, travelType});
    try {
        const response = await fetch('/generate_itinerary', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ from, destination, budget, startDate, duration, travelType })
        });
        const data = await response.json();
        if (data.success) {
            if (downloadBtn) {
                downloadBtn.style.display = 'inline-block';
            }
            const listenBtn = document.getElementById('listenBtn');
            if (listenBtn) {
                listenBtn.style.display = 'inline-block';
            }
            
            return `
                <h3>Itinerary from ${from} to ${destination}</h3>
                <p><strong>Budget:</strong> ${budget}, <strong>Start Date:</strong> ${startDate}, <strong>Duration:</strong> ${duration} days, <strong>Travel Type:</strong> ${travelType}</p>
                ${data.itinerary}
            `;
        } else {
            console.error('Failed to generate itinerary:', data.message);
            return '<p>Sorry, could not generate itinerary at this time.</p>';
        }
    } catch (error) {
        console.error('Error in generateItinerary:', error);
        return '<p>Sorry, something went wrong while generating the itinerary.</p>';
    }
}

function printItinerary() {
    const printContents = document.getElementById('itineraryResult').innerHTML;
    const originalContents = document.body.innerHTML;

    document.body.innerHTML = printContents;
    window.print();
    document.body.innerHTML = originalContents;
    // optional: No reload needed if you don't want to reset the form
}

document.addEventListener('DOMContentLoaded', function() {
    const tripForm = document.getElementById('tripForm');
    if (tripForm) {
        tripForm.addEventListener('submit', function(event) {
            try {
                // No changes here, just catch any synchronous errors
            } catch (err) {
                console.error("Error during form submission:", err);
                alert("An unexpected error occurred. Please check the console for details.");
                event.preventDefault();
            }
        });
    }
});

function calculateEndDate(startDateStr, durationDays) {
    const startDate = new Date(startDateStr);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + durationDays);
    const year = endDate.getFullYear();
    const month = String(endDate.getMonth() + 1).padStart(2, '0');
    const day = String(endDate.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}
document.addEventListener('DOMContentLoaded', function () {
    const listenBtn = document.getElementById('listenBtn');

    if (listenBtn) {
        listenBtn.addEventListener('click', () => {
            const text = document.getElementById('itineraryResult').innerText;
            if ('speechSynthesis' in window) {
                const speech = new SpeechSynthesisUtterance(text);
                speech.lang = 'en-US';
                speech.pitch = 1;
                speech.rate = 1;
                window.speechSynthesis.cancel(); // Cancel ongoing speech
                window.speechSynthesis.speak(speech);
            } else {
                alert("Sorry, your browser doesn't support text-to-speech.");
            }
        });
    }
});
let speechUtterance;  // Global variable for utterance

document.addEventListener('DOMContentLoaded', function () {
    const playBtn = document.getElementById('playBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    const resumeBtn = document.getElementById('resumeBtn');
    const stopBtn = document.getElementById('stopBtn');
    const speechControls = document.getElementById('speechControls');

    if (playBtn && pauseBtn && resumeBtn && stopBtn) {
        playBtn.addEventListener('click', () => {
            const text = document.getElementById('itineraryResult').innerText;
            if ('speechSynthesis' in window) {
                if (window.speechSynthesis.speaking) {
                    window.speechSynthesis.cancel(); // Stop current
                }
                speechUtterance = new SpeechSynthesisUtterance(text);
                speechUtterance.lang = 'en-US';
                window.speechSynthesis.speak(speechUtterance);
            } else {
                alert("Sorry, your browser doesn't support text-to-speech.");
            }
        });

        pauseBtn.addEventListener('click', () => {
            if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
                window.speechSynthesis.pause();
            }
        });

        resumeBtn.addEventListener('click', () => {
            if (window.speechSynthesis.paused) {
                window.speechSynthesis.resume();
            }
        });

        stopBtn.addEventListener('click', () => {
            if (window.speechSynthesis.speaking) {
                window.speechSynthesis.cancel();
            }
        });
    }

    // Show controls when itinerary is available
    const observer = new MutationObserver(() => {
        if (document.getElementById('itineraryResult').innerText.trim().length > 0) {
            speechControls.style.display = 'block';
        }
    });

    observer.observe(document.getElementById('itineraryResult'), { childList: true, subtree: true });
});
