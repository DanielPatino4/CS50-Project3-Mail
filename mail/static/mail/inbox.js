document.addEventListener('DOMContentLoaded', function() {
  document.querySelector('#inbox').addEventListener('click', () => load_mailbox('inbox'));
  document.querySelector('#sent').addEventListener('click', () => load_mailbox('sent'));
  document.querySelector('#archived').addEventListener('click', () => load_mailbox('archive'));
  document.querySelector('#compose').addEventListener('click', () => compose_email());

  document.querySelector('#compose-form').addEventListener('submit', send_email);

  load_mailbox('inbox');
});

function compose_email(reply_to = null) {
  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#email-detail-view').style.display = 'none';
  document.querySelector('#compose-view').style.display = 'block';

  if (reply_to) {
    document.querySelector('#compose-recipients').value = reply_to.sender;
    const subj = reply_to.subject.startsWith('Re: ') ? reply_to.subject : `Re: ${reply_to.subject}`;
    document.querySelector('#compose-subject').value = subj;
    document.querySelector('#compose-body').value = `\n\nOn ${reply_to.timestamp} ${reply_to.sender} wrote:\n${reply_to.body}`;
  } else {
    document.querySelector('#compose-recipients').value = '';
    document.querySelector('#compose-subject').value = '';
    document.querySelector('#compose-body').value = '';
  }
}

function send_email(event) {
  event.preventDefault();

  const recipients = document.querySelector('#compose-recipients').value;
  const subject = document.querySelector('#compose-subject').value;
  const body = document.querySelector('#compose-body').value;

  fetch('/emails', {
    method: 'POST',
    body: JSON.stringify({
      recipients: recipients,
      subject: subject,
      body: body
    })
  })
  .then(response => response.json())
  .then(result => {
    if (result.error) {
      alert(result.error);
    } else {
      load_mailbox('sent');
    }
  });
}

function load_mailbox(mailbox) {
  document.querySelector('#emails-view').style.display = 'block';
  document.querySelector('#compose-view').style.display = 'none';
  document.querySelector('#email-detail-view').style.display = 'none';

  document.querySelector('#emails-view').innerHTML = `<h3>${mailbox.charAt(0).toUpperCase() + mailbox.slice(1)}</h3>`;

  fetch(`/emails/${mailbox}`)
    .then(response => response.json())
    .then(emails => {
      emails.forEach(email => {
        const emailDiv = document.createElement('div');
        emailDiv.className = 'email-item';
        emailDiv.style.border = '1px solid #ccc';
        emailDiv.style.padding = '10px';
        emailDiv.style.margin = '5px 0';
        emailDiv.style.cursor = 'pointer';
        emailDiv.style.backgroundColor = email.read ? '#f0f0f0' : 'white';

        emailDiv.innerHTML = `
          <strong>${email.sender}</strong>
          <span style="float: right;">${email.timestamp}</span><br>
          ${email.subject}
        `;

        emailDiv.addEventListener('click', () => view_email(email.id));
        document.querySelector('#emails-view').append(emailDiv);
      });
    });
}

function view_email(email_id) {
  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#compose-view').style.display = 'none';
  document.querySelector('#email-detail-view').style.display = 'block';

  fetch(`/emails/${email_id}`)
    .then(response => response.json())
    .then(email => {
      document.querySelector('#email-detail-view').innerHTML = `
        <p><strong>From:</strong> ${email.sender}</p>
        <p><strong>To:</strong> ${email.recipients.join(', ')}</p>
        <p><strong>Subject:</strong> ${email.subject}</p>
        <p><strong>Timestamp:</strong> ${email.timestamp}</p>
        <button class="btn btn-sm btn-primary" id="reply-btn">Reply</button>
        ${email.sender !== document.querySelector('h2').innerHTML ? 
          `<button class="btn btn-sm btn-secondary" id="archive-btn">${email.archived ? 'Unarchive' : 'Archive'}</button>` : ''}
        <hr>
        <p>${email.body}</p>
      `;

      document.querySelector('#reply-btn').addEventListener('click', () => compose_email(email));

      const archiveBtn = document.querySelector('#archive-btn');
      if (archiveBtn) {
        archiveBtn.addEventListener('click', () => {
          fetch(`/emails/${email_id}`, {
            method: 'PUT',
            body: JSON.stringify({
              archived: !email.archived
            })
          })
          .then(() => load_mailbox('inbox'));
        });
      }

      if (!email.read) {
        fetch(`/emails/${email_id}`, {
          method: 'PUT',
          body: JSON.stringify({
            read: true
          })
        });
      }
    });
}