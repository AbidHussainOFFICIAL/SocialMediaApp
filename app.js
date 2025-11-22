const STORAGE_KEYS = {
    users: 'feedUsers',
    posts: 'feedPosts',
    currentUser: 'feedCurrentUser',
    sortKey: 'feedSortKey',
    theme: 'appTheme'
};


let appState = {
    users: JSON.parse(localStorage.getItem(STORAGE_KEYS.users)) || [],
    
    posts: (JSON.parse(localStorage.getItem(STORAGE_KEYS.posts)) || []).map(post => ({
        ...post,
        likes: Math.max(0, Number(post.likes) || 0), 
        isLiked: post.isLiked === true 
    })),

    currentUser: JSON.parse(localStorage.getItem(STORAGE_KEYS.currentUser)) || null,
    currentSort: localStorage.getItem(STORAGE_KEYS.sortKey) || 'latest',
    theme: localStorage.getItem(STORAGE_KEYS.theme) || 'light'
};


const saveState = () => {
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(appState.users));
    localStorage.setItem(STORAGE_KEYS.posts, JSON.stringify(appState.posts));
    localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(appState.currentUser));
    localStorage.setItem(STORAGE_KEYS.sortKey, appState.currentSort);
    localStorage.setItem(STORAGE_KEYS.theme, appState.theme);
};

// --- DOM & Element ---

const get = (selector) => document.querySelector(selector);
const getAll = (selector) => document.querySelectorAll(selector);

const DOM = {
    authScreen: get('#authScreen'),
    appFeed: get('#appFeed'),
    userHeaderInfo: get('#userHeaderInfo'),
    welcomeUserText: get('#welcomeUserText'),
    postList: get('#postList'),
    
    // Forms & Controls
    signupForm: get('#signupForm'),
    loginForm: get('#loginForm'),
    newPostForm: get('#newPostForm'),
    logoutButton: get('#logoutButton'),
    searchBar: get('#searchBar'),
    themeToggleBtn: get('#themeToggleButton'),

    // Edit Modal elements
    editModal: get('#editModal'),
    editPostForm: get('#editPostForm'),
    editContent: get('#editPostContent'),
    editImageUrl: get('#editPostImageUrl'),
    editPostIdInput: get('#editPostId'),
    cancelEditBtn: get('#closeModalBtn')
};

// --- Helper Functions ---

const formatTimeAgo = (isoDate) => {
    const date = new Date(isoDate);
    const seconds = Math.floor((new Date() - date) / 1000);
    
    // Check days, hours, minutes in order
    const intervals = [
        { label: 'd', seconds: 86400 },
        { label: 'h', seconds: 3600 },
        { label: 'm', seconds: 60 }
    ];

    for (const interval of intervals) {
        const count = Math.floor(seconds / interval.seconds);
        if (count > 1) return `${count}${interval.label} ago`;
    }
    return 'Just now';
};

// --- Post Rendering Logic ---

const buildPostCard = (post) => {
    const { id, userName, text, imageUrl, likes, isLiked, timestamp } = post;
    const isOwner = appState.currentUser && appState.currentUser.name === userName;

    // Create the main card element
    const card = document.createElement('div');
    card.className = 'post-card';
    card.dataset.postId = id; 

    // Post Header (Header, Timestamp, Options)
    const header = document.createElement('div');
    header.className = 'post-header';

    const author = document.createElement('h3');
    author.className = 'post-author';
    author.textContent = userName;

    const timestampSpan = document.createElement('span');
    timestampSpan.className = 'post-timestamp';
    timestampSpan.textContent = formatTimeAgo(timestamp);

    const optionsDiv = document.createElement('div');
    optionsDiv.className = 'post-options';
    
    // Add Edit/Delete buttons
    if (isOwner) {
        // Edit Button
        const editBtn = document.createElement('button');
        editBtn.className = 'action-btn edit-btn';
        editBtn.dataset.id = id;
        editBtn.title = 'Edit Post';
        const editIcon = document.createElement('i');
        editIcon.className = 'fas fa-edit';
        editBtn.appendChild(editIcon);
        editBtn.addEventListener('click', () => showEditModal(id));
        optionsDiv.appendChild(editBtn);

        // Delete Button
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'action-btn delete-btn';
        deleteBtn.dataset.id = id;
        deleteBtn.title = 'Delete Post';
        const deleteIcon = document.createElement('i');
        deleteIcon.className = 'fas fa-trash-alt';
        deleteBtn.appendChild(deleteIcon);
        deleteBtn.addEventListener('click', () => removePost(id));
        optionsDiv.appendChild(deleteBtn);
    }

    header.appendChild(author);
    header.appendChild(timestampSpan);
    header.appendChild(optionsDiv);
    card.appendChild(header);

    // Post Body (Text)
    const body = document.createElement('p');
    body.className = 'post-body';
    
    // for <br> 
    const contentParts = text.split('\n');
    contentParts.forEach((part, index) => {
        body.appendChild(document.createTextNode(part));
        if (index < contentParts.length - 1) {
            body.appendChild(document.createElement('br'));
        }
    });

    card.appendChild(body);

    // Post Image (if present)
    if (imageUrl) {
        const imageContainer = document.createElement('div');
        imageContainer.className = 'post-image';
        const img = document.createElement('img');
        img.src = imageUrl;
        img.alt = 'Post image';
        img.loading = 'lazy';
        imageContainer.appendChild(img);
        card.appendChild(imageContainer);
    }
    
    // Post Footer (Like button)
    const footer = document.createElement('div');
    footer.className = 'post-footer';

    const likeBtn = document.createElement('button');
    likeBtn.className = `action-btn like-btn ${isLiked ? 'is-liked' : ''}`;
    likeBtn.dataset.id = id;
    likeBtn.title = 'Like';
    
    const likeIcon = document.createElement('i');
    likeIcon.className = `${isLiked ? 'fas' : 'far'} fa-heart`; // fas is filled, far is outline
    
    const likeCount = document.createElement('span');
    likeCount.className = 'like-count';
    likeCount.textContent = likes;

    likeBtn.appendChild(likeIcon);
    likeBtn.appendChild(likeCount);
    
    // Attach event listener for like
    likeBtn.addEventListener('click', () => toggleLike(id));
    
    footer.appendChild(likeBtn);
    card.appendChild(footer);

    return card;
};


const renderFeed = (postsToRender = appState.posts) => {
    DOM.postList.innerHTML = ''; // Clear existing posts
    
    let sortedPosts = [...postsToRender]; 
    
    // Sorting Logic
    switch (appState.currentSort) {
        case 'oldest':
            sortedPosts.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
            break;
        case 'topLiked':
            sortedPosts.sort((a, b) => b.likes - a.likes);
            break;
        case 'latest': 
        default:
            sortedPosts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
            break;
    }

    // Visually highlight the active sort button
    getAll('.sort-btn').forEach(btn => {
        btn.classList.toggle('active-sort', btn.dataset.sortKey === appState.currentSort);
    });

    if (sortedPosts.length === 0) {
        DOM.postList.innerHTML = '<p style="text-align: center; color: var(--text-subtle); margin-top: 30px;">Nothing to see here yet! Why not post something?</p>';
        return;
    }

    sortedPosts.forEach(post => DOM.postList.appendChild(buildPostCard(post)));
};


// --- Post Action ---

DOM.newPostForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const text = get('#postContent').value.trim();
    const imageUrl = get('#postImageUrl').value.trim();

    if (!text) return alert('Your post needs some text!');

    const newPost = {
        id: Date.now().toString(),
        userName: appState.currentUser.name,
        text: text,
        imageUrl: imageUrl,
        likes: 0, 
        isLiked: false, 
        timestamp: new Date().toISOString(),
    };

    appState.posts.unshift(newPost); // Add to the front
    saveState();

    DOM.newPostForm.reset();
    appState.currentSort = 'latest';
    renderFeed(); 
});

/** Deletes post  */
const removePost = (postId) => {
    if (!confirm('Are you sure you want to delete this post? This cannot be undone.')) return;

    appState.posts = appState.posts.filter(p => p.id !== postId);
    saveState();
    
    // Remove element from DOM
    get(`.post-card[data-post-id="${postId}"]`).remove();

    if (appState.posts.length === 0) renderFeed(); 
};

/** Opens the edit modal */
const showEditModal = (postId) => {
    const post = appState.posts.find(p => p.id === postId);
    if (!post) return;

    DOM.editPostIdInput.value = post.id;
    DOM.editContent.value = post.text;
    DOM.editImageUrl.value = post.imageUrl;
    
    DOM.editModal.classList.remove('hidden');
};

/** Closes the edit modal. */
const hideEditModal = () => {
    DOM.editModal.classList.add('hidden');
};
DOM.cancelEditBtn.addEventListener('click', hideEditModal);

/** saving changes from edit form. */
DOM.editPostForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const postId = DOM.editPostIdInput.value;
    const newText = DOM.editContent.value.trim();
    const newImageUrl = DOM.editImageUrl.value.trim();

    if (!newText) return alert('Post content cannot be empty.');

    const post = appState.posts.find(p => p.id === postId);
    if (!post) return;

    post.text = newText;
    post.imageUrl = newImageUrl;

    saveState();
    hideEditModal();
    renderFeed(); // show the update
});

/** like status and updates the count. */
const toggleLike = (postId) => {
    const post = appState.posts.find(p => p.id === postId);
    if (!post) return;

    post.isLiked = !post.isLiked;

    // increment/decrement
    post.likes += post.isLiked ? 1 : -1;
    post.likes = Math.max(0, post.likes); 
    saveState();
    
    //  DOM update
    const card = get(`.post-card[data-post-id="${postId}"]`);
    if (card) {
        const likeBtn = card.querySelector('.like-btn');
        const likeIcon = card.querySelector('i');
        const count = card.querySelector('.like-count');

        likeBtn.classList.toggle('is-liked', post.isLiked);
        likeIcon.classList.toggle('fas', post.isLiked);
        likeIcon.classList.toggle('far', !post.isLiked); 
        count.textContent = post.likes;
    }
    
    if (appState.currentSort === 'topLiked') {
         renderFeed();
    }
};


// --- Search, Sort, and Theme  ---

DOM.searchBar.addEventListener('input', () => {
    const query = DOM.searchBar.value.toLowerCase();
    
    // Filter original list
    const searchResults = appState.posts.filter(post => 
        post.text.toLowerCase().includes(query) || 
        post.userName.toLowerCase().includes(query)
    );
    renderFeed(searchResults); 
});

getAll('.sort-btn').forEach(button => {
    button.addEventListener('click', (e) => {
        const newSortKey = e.currentTarget.dataset.sortKey;
        
        if (appState.currentSort === newSortKey) return; 

        appState.currentSort = newSortKey;
        saveState();
        renderFeed();
    });
});

const updateTheme = () => {
    document.body.className = `${appState.theme}-theme`;
    const icon = DOM.themeToggleBtn.querySelector('i');
    
    if (icon) {
        if (appState.theme === 'dark') {
            icon.className = 'fas fa-sun'; 
        } else {
            icon.className = 'fas fa-moon';
        }
    }
};

DOM.themeToggleBtn.addEventListener('click', () => {
    appState.theme = appState.theme === 'light' ? 'dark' : 'light';
    saveState();
    updateTheme();
});


// --- Authentication Flow ---

const switchView = () => {
    if (appState.currentUser) {
        // Show feed, hide auth
        DOM.authScreen.classList.add('hidden');
        DOM.appFeed.classList.remove('hidden');
        DOM.userHeaderInfo.classList.remove('hidden');
        DOM.welcomeUserText.textContent = `Welcome, ${appState.currentUser.name}!`;
        renderFeed(); 
    } else {
        // Show auth, hide feed
        DOM.authScreen.classList.remove('hidden');
        DOM.appFeed.classList.add('hidden');
        DOM.userHeaderInfo.classList.add('hidden');
    }
};

const toggleAuthForms = (e) => {
    e.preventDefault();
    DOM.signupForm.classList.toggle('hidden');
    DOM.loginForm.classList.toggle('hidden');
};

/** Handles new user registration. */
const handleSignup = (e) => {
    e.preventDefault();
    const name = e.target.querySelector('#signupName').value.trim();
    const email = e.target.querySelector('#signupEmail').value.trim();
    const password = e.target.querySelector('#signupPassword').value.trim();

    if (appState.users.some(u => u.email === email)) {
        return alert('Oops, that email is already registered.');
    }

    appState.users.push({ name, email, password });
    saveState();
    alert('Success! Your account is created. Please log in now.');
    toggleAuthForms(e);
};

/** Handles user sign-in. */
const handleLogin = (e) => {
    e.preventDefault();
    const email = e.target.querySelector('#loginEmail').value.trim();
    const password = e.target.querySelector('#loginPassword').value.trim();

    const user = appState.users.find(u => u.email === email && u.password === password);

    if (user) {
        appState.currentUser = user;
        saveState();
        switchView();
    } else {
        alert('Invalid email or password. Double-check your details!');
    }
};

/** Handles user sign-out. */
const handleLogout = () => {
    appState.currentUser = null;
    saveState(); 
    switchView(); 
};


// --- App Initialization ---

const init = () => {
    
    updateTheme(); 

    get('#showLoginLink').addEventListener('click', toggleAuthForms);
    get('#showSignupLink').addEventListener('click', toggleAuthForms);
    DOM.signupForm.addEventListener('submit', handleSignup);
    DOM.loginForm.addEventListener('submit', handleLogin);
    DOM.logoutButton.addEventListener('click', handleLogout); 
    
    switchView();
};

document.addEventListener('DOMContentLoaded', init);