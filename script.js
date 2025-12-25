// Import Supabase client
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Initialize Supabase
const SUPABASE_URL = 'https://fjxzdayvdbvyykoaqqbu.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZqeHpkYXl2ZGJ2eXlrb2FxcWJ1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDU2OTIyMzMsImV4cCI6MjA2MTI2ODIzM30.sxQTNxcaX4ByLGgOkd8n0LuxoV3xO7WVm2R-SXOMxJ8';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
// ---------------------- Auth Functions ----------------------

// Handle Login
async function handleLogin(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password
    });
    return { data, error };
}

// Handle SignUp
async function handleSignUp(email, password, metadata) {
    const { data, error } = await supabase.auth.signUp({
        email: email,
        password: password,
        options: { data: metadata }
    });
    return { data, error };
}

// ---------------------- Task Management ----------------------

// Update Task Status
async function updateTaskStatus(taskId, completed) {
    const { data: userData } = await supabase.auth.getUser();
    const { data, error } = await supabase
        .from('user_tasks')
        .upsert({
            user_id: userData.user.id,
            task_id: taskId,
            is_completed: completed,
            completed_on: completed ? new Date().toISOString() : null
        });
    return { data, error };
}

// Calculate Progress
async function calculateProgress() {
    const { data: userData } = await supabase.auth.getUser();
    const { data: tasks, error } = await supabase
        .from('user_tasks')
        .select('is_completed')
        .eq('user_id', userData.user.id);

    const completed = tasks.filter(t => t.is_completed).length;
    return tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
}

// ---------------------- UI Loading and Events ----------------------

document.addEventListener('DOMContentLoaded', async () => {
    // Check user authentication
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        window.location.href = 'index.html'; // 🔥 Redirect if not logged in
        return;
    }

    // Optional: Load particle background
    if (typeof tsParticles !== "undefined" && document.getElementById("background")) {
        tsParticles.load("background", {
            particles: {
                number: { value: 100, density: { enable: true, value_area: 800 }},
                color: { value: "#ffffff" },
                shape: { type: "circle" },
                opacity: { value: 0.8, random: true, anim: { enable: true, speed: 0.2 }},
                size: { value: 3, random: true, anim: { enable: true, speed: 2 }},
                line_linked: { enable: true, distance: 150, color: "#ffffff", opacity: 0.6 },
                move: { enable: true, speed: 1.5 }
            },
            interactivity: {
                events: {
                    onhover: { enable: true, mode: "grab" },
                    onclick: { enable: true, mode: "push" }
                }
            }
        });
    }

    // Load and Render Tasks
    const { data: tasks, error } = await supabase
        .from('roadmaps')
        .select('*')
        .eq('year', user.user_metadata.year)
        .eq('specialization', user.user_metadata.specialization);

    if (error) {
        console.error('Error fetching tasks:', error.message);
    } else {
        renderTasks(tasks);
    }
});

// Render Tasks
async function renderTasks(tasks) {
    const container = document.querySelector('.roadmap-sections');
    if (!container) return; // If not found, avoid errors

    let html = '';

    tasks.forEach((task) => {
        html += `
            <div class="roadmap-section">
                <div class="section-header">
                    <h2>${task.task_name}</h2>
                    <div class="task-check" data-task-id="${task.id}">
                        ${task.is_completed ? '<i class="fas fa-check-circle"></i>' : '<span class="unchecked-circle"></span>'}
                    </div>
                </div>
                <p>${task.task_description || ''}</p>
            </div>
        `;
    });

    container.innerHTML = html;
    attachTaskListeners();
}

// Attach Listeners for each task checkbox
function attachTaskListeners() {
    document.querySelectorAll('.task-check').forEach(check => {
        check.addEventListener('click', async () => {
            const taskId = check.dataset.taskId;
            const currentlyChecked = check.innerHTML.includes('check-circle');

            const { error } = await updateTaskStatus(taskId, !currentlyChecked);

            if (!error) {
                check.innerHTML = currentlyChecked 
                    ? '<span class="unchecked-circle"></span>'
                    : '<i class="fas fa-check-circle"></i>';

                updateProgressBars();
            }
        });
    });
}

// Update Progress Bars after completing tasks
async function updateProgressBars() {
    const progressValueElement = document.querySelector('.progress-value');
    const progressFillElement = document.querySelector('.progress-fill');

    const percent = await calculateProgress();

    if (progressValueElement) progressValueElement.innerText = `${percent}%`;
    if (progressFillElement) progressFillElement.style.width = `${percent}%`;
}

