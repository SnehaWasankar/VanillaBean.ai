// Constants
const FIELD_SELECTORS = 'input, select, textarea';
const MAX_LABEL_LENGTH = 100;

/**
 * Find and log all form fields on the page
 * This function detects form fields and attempts to find their labels
 * using various methods (aria-label, for attribute, parent label, etc.)
 */
function findFormFields() {
  const inputs = document.querySelectorAll(FIELD_SELECTORS);

  console.log('=== FORM FIELDS DETECTED ===');
  console.log(`Total fields found: ${inputs.length}`);
  console.log('============================');

  inputs.forEach((input, index) => {
    const tagName = input.tagName.toLowerCase();
    const type = input.type?.toLowerCase() || 'N/A';
    const id = input.id || 'N/A';
    const name = input.name || 'N/A';
    const placeholder = input.placeholder || 'N/A';

    // Try to find label using multiple methods
    let label = 'N/A';
    let labelSource = 'None';

    // Check aria-label
    if (input.hasAttribute('aria-label')) {
      label = input.getAttribute('aria-label');
      labelSource = 'aria-label';
    }
    // Check for attribute
    else if (input.id) {
      const labelByFor = document.querySelector(`label[for="${input.id}"]`);
      if (labelByFor) {
        label = labelByFor.textContent.trim();
        labelSource = 'for attribute';
      }
    }
    // Check aria-labelledby
    else if (input.hasAttribute('aria-labelledby')) {
      const labelledBy = input.getAttribute('aria-labelledby');
      const labelledElement = document.getElementById(labelledBy);
      if (labelledElement) {
        label = labelledElement.textContent.trim();
        labelSource = 'aria-labelledby';
      }
    }
    // Check parent label
    else if (input.closest('label')) {
      const parentLabel = input.closest('label');
      label = parentLabel.textContent.trim();
      labelSource = 'parent label';
    }
    // Check sibling label
    else if (input.nextElementSibling && input.nextElementSibling.tagName.toLowerCase() === 'label') {
      label = input.nextElementSibling.textContent.trim();
      labelSource = 'sibling label';
    }
    // Check previous sibling text
    else if (input.previousElementSibling) {
      const prevText = input.previousElementSibling.textContent.trim();
      if (prevText && prevText.length < MAX_LABEL_LENGTH) {
        label = prevText;
        labelSource = 'previous sibling';
      }
    }
    // Check parent container text
    else if (input.parentElement) {
      const parentText = input.parentElement.textContent.trim();
      // Remove the input's own value if present
      const cleanText = parentText.replace(input.value || '', '').trim();
      if (cleanText && cleanText.length < MAX_LABEL_LENGTH) {
        label = cleanText;
        labelSource = 'parent container';
      }
    }

    console.log(`${index + 1}. ${tagName.toUpperCase()}`);
    console.log(`   Type: ${type}`);
    console.log(`   Label: "${label}"`);
    console.log(`   Label Source: ${labelSource}`);
    console.log(`   ID: "${id}"`);
    console.log(`   Name: "${name}"`);
    console.log(`   Placeholder: "${placeholder}"`);
    console.log(`   Current Value: "${input.value || 'N/A'}"`);
    console.log('---');
  });

  console.log('============================');
}

// Expose function globally for manual testing
window.findFormFields = findFormFields;

// Auto-run on page load
findFormFields();
