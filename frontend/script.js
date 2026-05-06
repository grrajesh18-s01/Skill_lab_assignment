const assignmentForm = document.getElementById('assignment-form');
const assignmentsList = document.getElementById('assignments-list');
const assignmentMessage = document.getElementById('assignment-message');

async function fetchAssignments() {
  try {
    const response = await fetch('/assignments');
    const assignments = await response.json();
    renderAssignments(assignments);
  } catch (error) {
    console.error('Fetch assignments failed:', error);
    assignmentMessage.textContent = 'Unable to load assignments.';
    assignmentMessage.className = 'message error';
  }
}

function createAlert(message, type = 'success') {
  const alert = document.createElement('div');
  alert.className = `alert ${type}`;
  alert.textContent = message;
  return alert;
}

async function submitAssignment(event, assignmentId, card) {
  event.preventDefault();
  const studentNameInput = card.querySelector('.student-name');
  const contentInput = card.querySelector('.submission-content');
  const alertContainer = card.querySelector('.alert-container');

  alertContainer.innerHTML = '';
  const studentName = studentNameInput.value.trim();
  const content = contentInput.value.trim();

  if (!studentName || !content) {
    alertContainer.appendChild(createAlert('Enter your name and content.', 'error'));
    return;
  }

  try {
    const response = await fetch('/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assignmentId, studentName, content }),
    });

    const result = await response.json();
    if (!response.ok) {
      const type = result.message === 'Deadline passed' || result.message === 'Already submitted' ? 'error' : 'error';
      alertContainer.appendChild(createAlert(result.message || 'Submission failed.', type));
      return;
    }

    alertContainer.appendChild(createAlert('Submitted', 'success'));
    studentNameInput.value = '';
    contentInput.value = '';
    loadSubmissions(assignmentId, card);
  } catch (error) {
    console.error('Submit error:', error);
    alertContainer.appendChild(createAlert('Submission failed.', 'error'));
  }
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleString([], { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function renderSubmissions(submissions, submissionsContainer) {
  submissionsContainer.innerHTML = '';
  if (!submissions.length) {
    submissionsContainer.textContent = 'No submissions yet.';
    submissionsContainer.className = 'submissions-empty';
    return;
  }

  submissionsContainer.className = 'submissions-list';
  submissions.forEach((submission) => {
    const item = document.createElement('div');
    item.className = 'submission-item';
    item.innerHTML = `
      <strong>${submission.studentName}</strong>
      <span>${formatDate(submission.submittedAt)}</span>
      <p>${submission.content}</p>
    `;
    submissionsContainer.appendChild(item);
  });
}

async function loadSubmissions(assignmentId, card) {
  const submissionsContainer = card.querySelector('.submissions-container');
  submissionsContainer.textContent = 'Loading submissions...';

  try {
    const response = await fetch(`/submissions/${assignmentId}`);
    const submissions = await response.json();
    renderSubmissions(submissions, submissionsContainer);
  } catch (error) {
    console.error('Load submissions failed:', error);
    submissionsContainer.textContent = 'Unable to load submissions.';
  }
}

function renderAssignments(assignments) {
  assignmentsList.innerHTML = '';
  if (!assignments.length) {
    assignmentsList.innerHTML = '<p class="empty-state">No assignments yet. Create one above.</p>';
    return;
  }

  assignments.forEach((assignment) => {
    const card = document.createElement('div');
    card.className = 'assignment-card';

    card.innerHTML = `
      <div class="assignment-header">
        <div>
          <h3>${assignment.title}</h3>
          <p class="meta">Subject: ${assignment.subject}</p>
          <p class="meta">Due: ${new Date(assignment.dueDate).toLocaleDateString()}</p>
        </div>
      </div>
      <div class="submission-form">
        <h4>Submit Work</h4>
        <label>
          Student Name
          <input type="text" class="student-name" placeholder="Your name" />
        </label>
        <label>
          Content
          <textarea class="submission-content" rows="3" placeholder="Submission content"></textarea>
        </label>
        <button class="submit-button">Submit</button>
        <div class="alert-container"></div>
      </div>
      <div class="submissions-section">
        <h4>Submissions</h4>
        <div class="submissions-container"></div>
      </div>
    `;

    const submitButton = card.querySelector('.submit-button');
    submitButton.addEventListener('click', (event) => submitAssignment(event, assignment._id, card));

    assignmentsList.appendChild(card);
    loadSubmissions(assignment._id, card);
  });
}

assignmentForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  assignmentMessage.textContent = '';
  const title = document.getElementById('title').value.trim();
  const subject = document.getElementById('subject').value.trim();
  const dueDate = document.getElementById('dueDate').value;

  if (!title || !subject || !dueDate) {
    assignmentMessage.textContent = 'Please fill in all assignment fields.';
    assignmentMessage.className = 'message error';
    return;
  }

  try {
    const response = await fetch('/assignments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, subject, dueDate }),
    });
    const result = await response.json();
    if (!response.ok) {
      assignmentMessage.textContent = result.message || 'Unable to create assignment.';
      assignmentMessage.className = 'message error';
      return;
    }

    assignmentMessage.textContent = 'Assignment created successfully.';
    assignmentMessage.className = 'message success';
    assignmentForm.reset();
    fetchAssignments();
  } catch (error) {
    console.error('Create assignment failed:', error);
    assignmentMessage.textContent = 'Unable to create assignment.';
    assignmentMessage.className = 'message error';
  }
});

window.addEventListener('load', fetchAssignments);
