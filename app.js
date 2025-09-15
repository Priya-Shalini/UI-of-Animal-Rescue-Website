// Global variables
let map;
let reportMap;
let markers = [];
let currentUser = null;
let animalReports = [];
let userLocation = null;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    initializeMaps();
    loadFirstAidContent();
    checkUserAuthentication();
    loadStats();
});

// Initialize the application
function initializeApp() {
    // Initialize AWS SDK
    AWS.config.update({
        region: 'us-east-1', // Replace with your AWS region
        credentials: new AWS.CognitoIdentityCredentials({
            IdentityPoolId: 'us-east-1:xxxx-xxxx-xxxx-xxxx' // Replace with your Cognito Identity Pool ID
        })
    });
    
    // Initialize Cognito
    const poolData = {
        UserPoolId: 'us-east-1_xxxxx', // Replace with your Cognito User Pool ID
        ClientId: 'xxxxx' // Replace with your Cognito App Client ID
    };
    
    window.userPool = new AmazonCognitoIdentity.CognitoUserPool(poolData);
}

// Setup event listeners
function setupEventListeners() {
    // Navigation
    document.getElementById('home-link').addEventListener('click', () => showSection('home-section'));
    document.getElementById('report-link').addEventListener('click', () => showSection('report-section'));
    document.getElementById('firstaid-link').addEventListener('click', () => showSection('firstaid-section'));
    document.getElementById('login-link').addEventListener('click', () => showSection('login-section'));
    document.getElementById('profile-link').addEventListener('click', () => showSection('profile-section'));
    document.getElementById('logout-link').addEventListener('click', logout);
    
    // Footer navigation
    document.getElementById('footer-home-link').addEventListener('click', () => showSection('home-section'));
    document.getElementById('footer-report-link').addEventListener('click', () => showSection('report-section'));
    document.getElementById('footer-firstaid-link').addEventListener('click', () => showSection('firstaid-section'));
    document.getElementById('footer-login-link').addEventListener('click', () => showSection('login-section'));
    
    // Authentication tabs
    document.querySelectorAll('.auth-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            const tabName = this.getAttribute('data-tab');
            switchAuthTab(tabName);
        });
    });
    
    // Profile tabs
    document.querySelectorAll('.profile-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            const tabName = this.getAttribute('data-tab');
            switchProfileTab(tabName);
        });
    });
    
    // First aid categories
    document.querySelectorAll('.category-card').forEach(card => {
        card.addEventListener('click', function() {
            const category = this.getAttribute('data-category');
            loadFirstAidCategoryContent(category);
        });
    });
    
    // Report form
    document.getElementById('animal-report-form').addEventListener('submit', submitAnimalReport);
    
    // Get location button
    document.getElementById('get-location-btn').addEventListener('click', getCurrentLocation);
    
    // Photo preview
    document.getElementById('animal-photo').addEventListener('change', previewPhoto);
    
    // Login form
    document.getElementById('login-user-form').addEventListener('submit', loginUser);
    
    // Register form
    document.getElementById('register-user-form').addEventListener('submit', registerUser);
    
    // Profile details form
    document.getElementById('profile-details-form').addEventListener('submit', updateProfileDetails);
    
    // Change avatar button
    document.getElementById('change-avatar-btn').addEventListener('click', changeProfileAvatar);
}

// Initialize maps
function initializeMaps() {
    // Home page map
    map = L.map('map').setView([40.7128, -74.0060], 13); // Default to New York
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    
    // Report page map
    reportMap = L.map('report-map').setView([40.7128, -74.0060], 13);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(reportMap);
    
    // Add click event to report map
    reportMap.on('click', function(e) {
        setReportLocation(e.latlng.lat, e.latlng.lng);
    });
    
    // Load existing animal reports on the home map
    loadAnimalReports();
}

// Show a specific section
function showSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Show the selected section
    document.getElementById(sectionId).classList.add('active');
    
    // If showing the report section, refresh the map
    if (sectionId === 'report-section') {
        setTimeout(() => {
            reportMap.invalidateSize();
        }, 100);
    }
    
    // If showing the profile section and user is logged in, load profile data
    if (sectionId === 'profile-section' && currentUser) {
        loadUserProfile();
    }
}

// Switch authentication tab
function switchAuthTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.auth-tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.getAttribute('data-tab') === tabName) {
            tab.classList.add('active');
        }
    });
    
    // Update tab content
    document.querySelectorAll('.auth-form').forEach(form => {
        form.classList.remove('active');
    });
    
    document.getElementById(`${tabName}-form`).classList.add('active');
}

// Switch profile tab
function switchProfileTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.profile-tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.getAttribute('data-tab') === tabName) {
            tab.classList.add('active');
        }
    });
    
    // Update tab content
    document.querySelectorAll('.profile-tab-content').forEach(content => {
        content.classList.remove('active');
    });
    
    document.getElementById(`profile-${tabName}`).classList.add('active');
    
    // Load specific tab content
    if (tabName === 'reports') {
        loadUserReports();
    } else if (tabName === 'rescues') {
        loadUserRescues();
    }
}

// Load first aid content
function loadFirstAidContent() {
    const firstAidContent = document.getElementById('firstaid-content');
    
    // Default content
    firstAidContent.innerHTML = `
        <h3>General First Aid Tips</h3>
        <p>Select a category above to view specific first aid instructions for different types of animals.</p>
        <div class="firstaid-tips">
            <div class="tip-card">
                <h4>Approach with Caution</h4>
                <p>Injured animals may be scared or in pain. Approach slowly and calmly, avoiding sudden movements.</p>
            </div>
            <div class="tip-card">
                <h4>Use Protective Gear</h4>
                <p>If possible, wear gloves to protect yourself from bites or scratches.</p>
            </div>
            <div class="tip-card">
                <h4>Minimize Stress</h4>
                <p>Keep noise to a minimum and avoid crowding the animal to reduce stress.</p>
            </div>
            <div class="tip-card">
                <h4>Contact Professionals</h4>
                <p>First aid is temporary care. Always seek professional veterinary help as soon as possible.</p>
            </div>
        </div>
    `;
}

// Load first aid content for a specific category
function loadFirstAidCategoryContent(category) {
    const firstAidContent = document.getElementById('firstaid-content');
    
    // Sample content for each category
    const content = {
        dogs: {
            title: 'First Aid for Dogs',
            tips: [
                {
                    title: 'Bleeding Wounds',
                    content: 'Apply direct pressure with a clean cloth or bandage. If bleeding is severe, elevate the wound if possible.'
                },
                {
                    title: 'Broken Bones',
                    content: 'Immobilize the affected area. Do not try to set the bone. Use a makeshift splint if necessary.'
                },
                {
                    title: 'Heatstroke',
                    content: 'Move the dog to a cool area. Offer small amounts of water. Wet the dog with cool (not cold) water.'
                },
                {
                    title: 'Choking',
                    content: 'Check the mouth for visible objects. If visible and easily removable, gently extract it. Do not push the object further down.'
                }
            ]
        },
        cats: {
            title: 'First Aid for Cats',
            tips: [
                {
                    title: 'Bite Wounds',
                    content: 'Clean the wound with saline solution or mild antiseptic. Apply antibiotic ointment if available.'
                },
                {
                    title: 'Poisoning',
                    content: 'Do not induce vomiting unless instructed by a professional. Keep the cat warm and contact a vet immediately.'
                },
                {
                    title: 'Burns',
                    content: 'Cool the burn with running water for at least 10 minutes. Do not apply ice or butter to the burn.'
                },
                {
                    title: 'Eye Injuries',
                    content: 'Flush the eye with saline solution. Do not apply any medication without veterinary advice.'
                }
            ]
        },
        birds: {
            title: 'First Aid for Birds',
            tips: [
                {
                    title: 'Broken Wings',
                    content: 'Gently wrap the bird in a towel to immobilize it. Place in a ventilated box for transport to a vet.'
                },
                {
                    title: 'Cat Attacks',
                    content: 'Birds attacked by cats need antibiotics even if wounds appear minor. Seek veterinary help immediately.'
                },
                {
                    title: 'Window Collisions',
                    content: 'Place the bird in a dark, quiet box with air holes. Check every 15 minutes. If not recovered in 2 hours, seek help.'
                },
                {
                    title: 'Feather Damage',
                    content: 'Do not pull out broken feathers. This can cause pain and bleeding. Let a professional handle it.'
                }
            ]
        },
        general: {
            title: 'General First Aid for All Animals',
            tips: [
                {
                    title: 'Safety First',
                    content: 'Ensure your own safety before helping an animal. Injured animals may bite or scratch out of fear.'
                },
                {
                    title: 'Restraint Methods',
                    content: 'Use towels or blankets to wrap small animals. For larger animals, create makeshift barriers.'
                },
                {
                    title: 'Transport',
                    content: 'Use sturdy boxes with air holes for small animals. For larger animals, use makeshift stretchers.'
                },
                {
                    title: 'Basic Supplies',
                    content: 'Keep a first aid kit with gauze, bandages, antiseptic, gloves, and emergency contact numbers.'
                }
            ]
        }
    };
    
    const categoryContent = content[category];
    
    firstAidContent.innerHTML = `
        <h3>${categoryContent.title}</h3>
        <div class="firstaid-tips">
            ${categoryContent.tips.map(tip => `
                <div class="tip-card">
                    <h4>${tip.title}</h4>
                    <p>${tip.content}</p>
                </div>
            `).join('')}
        </div>
    `;
}

// Get current location
function getCurrentLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            position => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                
                userLocation = { lat, lng };
                
                // Set the location on the report map
                setReportLocation(lat, lng);
                
                // Update the location input field
                document.getElementById('location').value = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
            },
            error => {
                console.error('Error getting location:', error);
                alert('Unable to get your location. Please enter it manually.');
            }
        );
    } else {
        alert('Geolocation is not supported by your browser. Please enter your location manually.');
    }
}

// Set report location on the map
function setReportLocation(lat, lng) {
    // Remove existing markers
    reportMap.eachLayer(layer => {
        if (layer instanceof L.Marker) {
            reportMap.removeLayer(layer);
        }
    });
    
    // Add new marker
    L.marker([lat, lng]).addTo(reportMap);
    
    // Update the location input field
    document.getElementById('location').value = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    
    // Center the map on the marker
    reportMap.setView([lat, lng], 15);
}

// Preview uploaded photo
function previewPhoto(event) {
    const preview = document.getElementById('photo-preview');
    const file = event.target.files[0];
    
    if (file) {
        const reader = new FileReader();
        
        reader.onload = function(e) {
            preview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
        };
        
        reader.readAsDataURL(file);
    } else {
        preview.innerHTML = '';
    }
}

// Submit animal report
function submitAnimalReport(event) {
    event.preventDefault();
    
    const animalType = document.getElementById('animal-type').value;
    const injuryType = document.getElementById('injury-type').value;
    const photoFile = document.getElementById('animal-photo').files[0];
    const location = document.getElementById('location').value;
    const description = document.getElementById('description').value;
    const reporterName = document.getElementById('reporter-name').value;
    const reporterContact = document.getElementById('reporter-contact').value;
    
    if (!photoFile) {
        alert('Please upload a photo of the animal.');
        return;
    }
    
    if (!location) {
        alert('Please provide the location of the animal.');
        return;
    }
    
    // Parse location
    let lat, lng;
    if (location.includes(',')) {
        const coords = location.split(',');
        lat = parseFloat(coords[0].trim());
        lng = parseFloat(coords[1].trim());
    } else {
        alert('Invalid location format. Please use latitude, longitude or select location on map.');
        return;
    }
    
    // Show loading indicator
    const submitButton = event.target.querySelector('button[type="submit"]');
    const originalText = submitButton.textContent;
    submitButton.textContent = 'Submitting...';
    submitButton.disabled = true;
    
    // Upload photo to S3
    uploadPhotoToS3(photoFile)
        .then(photoUrl => {
            // Create report object
            const report = {
                id: generateId(),
                animalType,
                injuryType,
                photoUrl,
                location: { lat, lng },
                description,
                reporterName,
                reporterContact,
                timestamp: new Date().toISOString(),
                status: 'pending',
                userId: currentUser ? currentUser.username : null
            };
            
            // Save report to DynamoDB
            return saveReportToDynamoDB(report);
        })
        .then(report => {
            // Add report to map
            addReportMarker(report);
            
            // Notify nearby helpers
            notifyNearbyHelpers(report);
            
            // Reset form
            document.getElementById('animal-report-form').reset();
            document.getElementById('photo-preview').innerHTML = '';
            
            // Show success message
            alert('Report submitted successfully! Nearby helpers have been notified.');
            
            // Navigate to home page
            showSection('home-section');
        })
        .catch(error => {
            console.error('Error submitting report:', error);
            alert('Error submitting report. Please try again.');
        })
        .finally(() => {
            // Reset button
            submitButton.textContent = originalText;
            submitButton.disabled = false;
        });
}

// Upload photo to S3
function uploadPhotoToS3(file) {
    return new Promise((resolve, reject) => {
        const s3 = new AWS.S3();
        
        const fileName = `animal-reports/${Date.now()}-${file.name}`;
        const params = {
            Bucket: 'animal-rescue-photos', // Replace with your S3 bucket name
            Key: fileName,
            Body: file,
            ContentType: file.type,
            ACL: 'public-read'
        };
        
        s3.upload(params, (err, data) => {
            if (err) {
                reject(err);
            } else {
                resolve(data.Location);
            }
        });
    });
}

// Save report to DynamoDB
function saveReportToDynamoDB(report) {
    return new Promise((resolve, reject) => {
        const docClient = new AWS.DynamoDB.DocumentClient();
        
        const params = {
            TableName: 'AnimalReports', // Replace with your DynamoDB table name
            Item: report
        };
        
        docClient.put(params, (err, data) => {
            if (err) {
                reject(err);
            } else {
                resolve(report);
            }
        });
    });
}

// Notify nearby helpers
function notifyNearbyHelpers(report) {
    const docClient = new AWS.DynamoDB.DocumentClient();
    
    // Query for helpers within a certain radius
    const params = {
        TableName: 'Users', // Replace with your DynamoDB table name
        FilterExpression: 'userType IN (:veterinarian, :animalRescuer) AND contains(serviceArea, :location)',
        ExpressionAttributeValues: {
            ':veterinarian': 'veterinarian',
            ':animalRescuer': 'animal-rescuer',
            ':location': `${report.location.lat},${report.location.lng}`
        }
    };
    
    docClient.scan(params, (err, data) => {
        if (err) {
            console.error('Error querying helpers:', err);
            return;
        }
        
        // Send notifications to each helper
        data.Items.forEach(helper => {
            sendNotification(helper, report);
        });
    });
}

// Send notification to a helper
function sendNotification(helper, report) {
    const sns = new AWS.SNS();
    
    const message = `
        New Animal Rescue Alert!
        
        Animal Type: ${report.animalType}
        Injury Type: ${report.injuryType}
        Location: ${report.location.lat}, ${report.location.lng}
        
        Please check the app for more details and to respond to this alert.
    `;
    
    const params = {
        Message: message,
        Subject: 'Animal Rescue Alert',
        TopicArn: helper.notificationTopicArn // Assuming each helper has a notification topic ARN
    };
    
    sns.publish(params, (err, data) => {
        if (err) {
            console.error('Error sending notification:', err);
        } else {
            console.log('Notification sent:', data.MessageId);
        }
    });
}

// Add report marker to map
function addReportMarker(report) {
    const icon = L.divIcon({
        html: `<div class="map-marker ${report.status}"></div>`,
        className: 'custom-marker',
        iconSize: [20, 20]
    });
    
    const marker = L.marker([report.location.lat, report.location.lng], { icon })
        .addTo(map)
        .bindPopup(`
            <div class="popup-content">
                <img src="${report.photoUrl}" alt="${report.animalType}" style="max-width: 200px;">
                <h3>${report.animalType} - ${report.injuryType}</h3>
                <p>${report.description || 'No description provided'}</p>
                <p><strong>Status:</strong> ${report.status}</p>
                <p><strong>Reported:</strong> ${new Date(report.timestamp).toLocaleString()}</p>
                ${report.reporterName ? `<p><strong>Reporter:</strong> ${report.reporterName}</p>` : ''}
            </div>
        `);
    
    markers.push(marker);
}

// Load animal reports from DynamoDB
function loadAnimalReports() {
    const docClient = new AWS.DynamoDB.DocumentClient();
    
    const params = {
        TableName: 'AnimalReports' // Replace with your DynamoDB table name
    };
    
    docClient.scan(params, (err, data) => {
        if (err) {
            console.error('Error loading reports:', err);
            return;
        }
        
        animalReports = data.Items;
        
        // Add markers to map
        animalReports.forEach(report => {
            addReportMarker(report);
        });
    });
}

// Login user
function loginUser(event) {
    event.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    const authenticationDetails = new AmazonCognitoIdentity.AuthenticationDetails({
        Username: email,
        Password: password
    });
    
    const cognitoUser = new AmazonCognitoIdentity.CognitoUser({
        Username: email,
        Pool: userPool
    });
    
    cognitoUser.authenticateUser(authenticationDetails, {
        onSuccess: function(result) {
            console.log('Login successful', result);
            
            // Get user data
            cognitoUser.getUserAttributes(function(err, attributes) {
                if (err) {
                    console.error('Error getting user attributes:', err);
                    return;
                }
                
                // Set current user
                currentUser = {
                    username: cognitoUser.username,
                    attributes: {}
                };
                
                attributes.forEach(attribute => {
                    currentUser.attributes[attribute.getName()] = attribute.getValue();
                });
                
                // Update UI
                updateUIForAuthenticatedUser();
                
                // Navigate to profile page
                showSection('profile-section');
                
                // Load user profile
                loadUserProfile();
            });
        },
        onFailure: function(err) {
            console.error('Login failed:', err);
            alert('Login failed: ' + err.message);
        }
    });
}

// Register user
function registerUser(event) {
    event.preventDefault();
    
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const phone = document.getElementById('register-phone').value;
    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('register-confirm-password').value;
    const userType = document.getElementById('register-user-type').value;
    const experience = document.getElementById('register-experience').value;
    const qualification = document.getElementById('register-qualification').value;
    const address = document.getElementById('register-address').value;
    const radius = document.getElementById('register-radius').value;
    
    if (password !== confirmPassword) {
        alert('Passwords do not match.');
        return;
    }
    
    const attributeList = [];
    
    attributeList.push(new AmazonCognitoIdentity.CognitoUserAttribute({
        Name: 'name',
        Value: name
    }));
    
    attributeList.push(new AmazonCognitoIdentity.CognitoUserAttribute({
        Name: 'phone_number',
        Value: phone
    }));
    
    attributeList.push(new AmazonCognitoIdentity.CognitoUserAttribute({
        Name: 'custom:user_type',
        Value: userType
    }));
    
    attributeList.push(new AmazonCognitoIdentity.CognitoUserAttribute({
        Name: 'custom:experience',
        Value: experience
    }));
    
    attributeList.push(new AmazonCognitoIdentity.CognitoUserAttribute({
        Name: 'custom:qualification',
        Value: qualification
    }));
    
    attributeList.push(new AmazonCognitoIdentity.CognitoUserAttribute({
        Name: 'address',
        Value: address
    }));
    
    attributeList.push(new AmazonCognitoIdentity.CognitoUserAttribute({
        Name: 'custom:service_radius',
        Value: radius
    }));
    
    userPool.signUp(email, password, attributeList, null, function(err, result) {
        if (err) {
            console.error('Registration failed:', err);
            alert('Registration failed: ' + err.message);
            return;
        }
        
        console.log('Registration successful', result);
        
        // Show confirmation message
        alert('Registration successful! Please check your email for verification code.');
        
        // Switch to login tab
        switchAuthTab('login');
    });
}

// Check if user is authenticated
function checkUserAuthentication() {
    const cognitoUser = userPool.getCurrentUser();
    
    if (cognitoUser !== null) {
        cognitoUser.getSession(function(err, session) {
            if (err) {
                console.error('Error getting session:', err);
                return;
            }
            
            if (session.isValid()) {
                // Get user data
                cognitoUser.getUserAttributes(function(err, attributes) {
                    if (err) {
                        console.error('Error getting user attributes:', err);
                        return;
                    }
                    
                    // Set current user
                    currentUser = {
                        username: cognitoUser.username,
                        attributes: {}
                    };
                    
                    attributes.forEach(attribute => {
                        currentUser.attributes[attribute.getName()] = attribute.getValue();
                    });
                    
                    // Update UI
                    updateUIForAuthenticatedUser();
                });
            }
        });
    }
}

// Update UI for authenticated user
function updateUIForAuthenticatedUser() {
    // Show/hide navigation items
    document.getElementById('login-link').style.display = 'none';
    document.getElementById('profile-link').style.display = 'block';
    document.getElementById('logout-link').style.display = 'block';
}

// Logout user
function logout() {
    if (currentUser) {
        const cognitoUser = userPool.getCurrentUser();
        
        if (cognitoUser !== null) {
            cognitoUser.signOut();
        }
        
        currentUser = null;
        
        // Update UI
        document.getElementById('login-link').style.display = 'block';
        document.getElementById('profile-link').style.display = 'none';
        document.getElementById('logout-link').style.display = 'none';
        
        // Navigate to home page
        showSection('home-section');
        
        alert('You have been logged out successfully.');
    }
}

// Load user profile
function loadUserProfile() {
    if (!currentUser) return;
    
    // Load user data from DynamoDB
    const docClient = new AWS.DynamoDB.DocumentClient();
    
    const params = {
        TableName: 'Users', // Replace with your DynamoDB table name
        Key: {
            'userId': currentUser.username
        }
    };
    
    docClient.get(params, (err, data) => {
        if (err) {
            console.error('Error loading user profile:', err);
            return;
        }
        
        const userData = data.Item;
        
        // Update profile UI
        document.getElementById('profile-name').textContent = userData.name || currentUser.attributes.name || 'User Name';
        document.getElementById('profile-type').textContent = getUserTypeDisplay(userData.userType || currentUser.attributes['custom:user_type']);
        document.getElementById('profile-rating-value').textContent = (userData.rating || 0).toFixed(1);
        
        // Update rating stars
        const rating = userData.rating || 0;
        const stars = document.querySelectorAll('.profile-rating .star');
        stars.forEach((star, index) => {
            if (index < Math.floor(rating)) {
                star.classList.add('filled');
            } else {
                star.classList.remove('filled');
            }
        });
        
        // Update profile avatar
        if (userData.avatarUrl) {
            document.getElementById('profile-avatar-img').src = userData.avatarUrl;
        }
        
        // Update profile details form
        document.getElementById('profile-name-input').value = userData.name || currentUser.attributes.name || '';
        document.getElementById('profile-email-input').value = currentUser.username;
        document.getElementById('profile-phone-input').value = userData.phone || currentUser.attributes.phone_number || '';
        document.getElementById('profile-type-input').value = userData.userType || currentUser.attributes['custom:user_type'] || '';
        document.getElementById('profile-experience-input').value = userData.experience || currentUser.attributes['custom:experience'] || '';
        document.getElementById('profile-qualification-input').value = userData.qualification || currentUser.attributes['custom:qualification'] || '';
        document.getElementById('profile-address-input').value = userData.address || currentUser.attributes.address || '';
        document.getElementById('profile-radius-input').value = userData.serviceRadius || currentUser.attributes['custom:service_radius'] || '';
        
        // Load user rewards
        loadUserRewards(userData);
    });
}

// Get user type display text
function getUserTypeDisplay(userType) {
    switch (userType) {
        case 'veterinarian':
            return 'Veterinarian';
        case 'animal-rescuer':
            return 'Animal Rescuer';
        case 'animal-lover':
            return 'Animal Lover';
        default:
            return 'User';
    }
}

// Update profile details
function updateProfileDetails(event) {
    event.preventDefault();
    
    if (!currentUser) return;
    
    const name = document.getElementById('profile-name-input').value;
    const phone = document.getElementById('profile-phone-input').value;
    const userType = document.getElementById('profile-type-input').value;
    const experience = document.getElementById('profile-experience-input').value;
    const qualification = document.getElementById('profile-qualification-input').value;
    const address = document.getElementById('profile-address-input').value;
    const radius = document.getElementById('profile-radius-input').value;
    
    // Update user data in DynamoDB
    const docClient = new AWS.DynamoDB.DocumentClient();
    
    const params = {
        TableName: 'Users', // Replace with your DynamoDB table name
        Key: {
            'userId': currentUser.username
        },
        UpdateExpression: 'set #name = :name, phone = :phone, userType = :userType, experience = :experience, qualification = :qualification, address = :address, serviceRadius = :serviceRadius',
        ExpressionAttributeNames: {
            '#name': 'name'
        },
        ExpressionAttributeValues: {
            ':name': name,
            ':phone': phone,
            ':userType': userType,
            ':experience': experience,
            ':qualification': qualification,
            ':address': address,
            ':serviceRadius': radius
        },
        ReturnValues: 'UPDATED_NEW'
    };
    
    docClient.update(params, (err, data) => {
        if (err) {
            console.error('Error updating profile:', err);
            alert('Error updating profile. Please try again.');
            return;
        }
        
        // Update current user data
        currentUser.attributes.name = name;
        currentUser.attributes.phone_number = phone;
        currentUser.attributes['custom:user_type'] = userType;
        currentUser.attributes['custom:experience'] = experience;
        currentUser.attributes['custom:qualification'] = qualification;
        currentUser.attributes.address = address;
        currentUser.attributes['custom:service_radius'] = radius;
        
        // Update profile UI
        document.getElementById('profile-name').textContent = name;
        document.getElementById('profile-type').textContent = getUserTypeDisplay(userType);
        
        alert('Profile updated successfully!');
    });
}

// Change profile avatar
function changeProfileAvatar() {
    if (!currentUser) return;
    
    // Create file input
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    
    input.onchange = function(e) {
        const file = e.target.files[0];
        
        if (file) {
            // Upload photo to S3
            uploadPhotoToS3(file)
                .then(photoUrl => {
                    // Update user data in DynamoDB
                    const docClient = new AWS.DynamoDB.DocumentClient();
                    
                    const params = {
                        TableName: 'Users', // Replace with your DynamoDB table name
                        Key: {
                            'userId': currentUser.username
                        },
                        UpdateExpression: 'set avatarUrl = :avatarUrl',
                        ExpressionAttributeValues: {
                            ':avatarUrl': photoUrl
                        },
                        ReturnValues: 'UPDATED_NEW'
                    };
                    
                    docClient.update(params, (err, data) => {
                        if (err) {
                            console.error('Error updating avatar:', err);
                            alert('Error updating avatar. Please try again.');
                            return;
                        }
                        
                        // Update profile UI
                        document.getElementById('profile-avatar-img').src = photoUrl;
                        
                        alert('Avatar updated successfully!');
                    });
                })
                .catch(error => {
                    console.error('Error uploading avatar:', error);
                    alert('Error uploading avatar. Please try again.');
                });
        }
    };
    
    input.click();
}

// Load user reports
function loadUserReports() {
    if (!currentUser) return;
    
    const docClient = new AWS.DynamoDB.DocumentClient();
    
    const params = {
        TableName: 'AnimalReports', // Replace with your DynamoDB table name
        FilterExpression: 'userId = :userId',
        ExpressionAttributeValues: {
            ':userId': currentUser.username
        }
    };
    
    docClient.scan(params, (err, data) => {
        if (err) {
            console.error('Error loading user reports:', err);
            return;
        }
        
        const reportsList = document.getElementById('user-reports-list');
        
        if (data.Items.length === 0) {
            reportsList.innerHTML = '<p>You have not submitted any reports yet.</p>';
            return;
        }
        
        reportsList.innerHTML = '';
        
        data.Items.forEach(report => {
            const reportCard = document.createElement('div');
            reportCard.className = 'report-card';
            
            reportCard.innerHTML = `
                <div class="report-header">
                    <h3>${report.animalType} - ${report.injuryType}</h3>
                    <span class="report-status ${report.status}">${report.status}</span>
                </div>
                <div class="report-body">
                    <img src="${report.photoUrl}" alt="${report.animalType}" class="report-thumbnail">
                    <div class="report-details">
                        <p><strong>Location:</strong> ${report.location.lat.toFixed(4)}, ${report.location.lng.toFixed(4)}</p>
                        <p><strong>Reported:</strong> ${new Date(report.timestamp).toLocaleString()}</p>
                        <p>${report.description || 'No description provided'}</p>
                    </div>
                </div>
            `;
            
            reportsList.appendChild(reportCard);
        });
    });
}

// Load user rescues
function loadUserRescues() {
    if (!currentUser) return;
    
    const docClient = new AWS.DynamoDB.DocumentClient();
    
    const params = {
        TableName: 'Rescues', // Replace with your DynamoDB table name
        FilterExpression: 'helperId = :helperId',
        ExpressionAttributeValues: {
            ':helperId': currentUser.username
        }
    };
    
    docClient.scan(params, (err, data) => {
        if (err) {
            console.error('Error loading user rescues:', err);
            return;
        }
        
        const rescuesList = document.getElementById('user-rescues-list');
        
        if (data.Items.length === 0) {
            rescuesList.innerHTML = '<p>You have not completed any rescues yet.</p>';
            return;
        }
        
        rescuesList.innerHTML = '';
        
        data.Items.forEach(rescue => {
            const rescueCard = document.createElement('div');
            rescueCard.className = 'rescue-card';
            
            rescueCard.innerHTML = `
                <div class="rescue-header">
                    <h3>${rescue.animalType} - ${rescue.injuryType}</h3>
                    <span class="rescue-rating">Rating: ${rescue.rating || 'Not rated'}/5</span>
                </div>
                <div class="rescue-body">
                    <div class="rescue-details">
                        <p><strong>Location:</strong> ${rescue.location.lat.toFixed(4)}, ${rescue.location.lng.toFixed(4)}</p>
                        <p><strong>Rescued:</strong> ${new Date(rescue.timestamp).toLocaleString()}</p>
                        <p><strong>Status:</strong> ${rescue.status}</p>
                        ${rescue.notes ? `<p><strong>Notes:</strong> ${rescue.notes}</p>` : ''}
                    </div>
                </div>
            `;
            
            rescuesList.appendChild(rescueCard);
        });
    });
}

// Load user rewards
function loadUserRewards(userData) {
    const rescuesCount = userData.rescuesCount || 0;
    const rating = userData.rating || 0;
    
    // Update reward status based on user data
    const rewards = document.querySelectorAll('.reward-card');
    
    rewards.forEach(reward => {
        const rewardTitle = reward.querySelector('h4').textContent;
        const statusElement = reward.querySelector('.reward-status');
        
        if (rewardTitle === 'First Rescue' && rescuesCount > 0) {
            statusElement.textContent = 'Earned';
            statusElement.className = 'reward-status earned';
        } else if (rewardTitle === 'Five Star Helper' && rating >= 5) {
            statusElement.textContent = 'Earned';
            statusElement.className = 'reward-status earned';
        } else if (rewardTitle === 'Animal Savior' && rescuesCount >= 10) {
            statusElement.textContent = 'Earned';
            statusElement.className = 'reward-status earned';
        } else if (rewardTitle === 'Community Hero' && rescuesCount >= 50) {
            statusElement.textContent = 'Earned';
            statusElement.className = 'reward-status earned';
        }
    });
}

// Load statistics
function loadStats() {
    const docClient = new AWS.DynamoDB.DocumentClient();
    
    // Get animals helped count
    const reportsParams = {
        TableName: 'AnimalReports', // Replace with your DynamoDB table name
        FilterExpression: 'status = :status',
        ExpressionAttributeValues: {
            ':status': 'resolved'
        }
    };
    
    docClient.scan(reportsParams, (err, data) => {
        if (err) {
            console.error('Error loading animals helped:', err);
            return;
        }
        
        document.getElementById('animals-helped').textContent = data.Items.length;
    });
    
    // Get active volunteers count
    const usersParams = {
        TableName: 'Users', // Replace with your DynamoDB table name
        FilterExpression: 'userType IN (:veterinarian, :animalRescuer)',
        ExpressionAttributeValues: {
            ':veterinarian': 'veterinarian',
            ':animalRescuer': 'animal-rescuer'
        }
    };
    
    docClient.scan(usersParams, (err, data) => {
        if (err) {
            console.error('Error loading active volunteers:', err);
            return;
        }
        
        document.getElementById('active-volunteers').textContent = data.Items.length;
    });
    
    // Get reports today count
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const todayReportsParams = {
        TableName: 'AnimalReports', // Replace with your DynamoDB table name
        FilterExpression: 'timestamp BETWEEN :today AND :tomorrow',
        ExpressionAttributeValues: {
            ':today': today.toISOString(),
            ':tomorrow': tomorrow.toISOString()
        }
    };
    
    docClient.scan(todayReportsParams, (err, data) => {
        if (err) {
            console.error('Error loading reports today:', err);
            return;
        }
        
        document.getElementById('reports-today').textContent = data.Items.length;
    });
}

// Generate unique ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}