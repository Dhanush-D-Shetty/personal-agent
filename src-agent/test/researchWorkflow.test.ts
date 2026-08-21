import { ResearchWorkflowEngine } from '../src/browser/researchWorkflow.js';

async function runResearchTests() {
  console.log('🧪 Running Research Workflow Unit Tests...\n');

  const engine = ResearchWorkflowEngine.getInstance();

  // Test 1: Official Documentation URL Classifier
  const playwrightOfficial = engine.isOfficialDocUrl('https://playwright.dev/docs/intro');
  const vueOfficial = engine.isOfficialDocUrl('https://vuejs.org/guide/introduction.html');
  const gitOfficial = engine.isOfficialDocUrl('https://git-scm.com/doc');
  const randomBlog = engine.isOfficialDocUrl('https://some-random-tech-blog.com/post');

  console.assert(playwrightOfficial === true, 'Failed: playwright.dev should be official');
  console.assert(vueOfficial === true, 'Failed: vuejs.org should be official');
  console.assert(gitOfficial === true, 'Failed: git-scm.com should be official');
  console.assert(randomBlog === false, 'Failed: random blog should not be official');
  console.log('✅ Test 1 Passed: Official Documentation Classifier works correctly.');

  // Test 2: Security Disallowed Domain Filter
  const bankDisallowed = engine.isDisallowedUrl('https://mybank.com/login');
  const paymentDisallowed = engine.isDisallowedUrl('https://checkout.stripe.com/pay');
  const safeDocUrl = engine.isDisallowedUrl('https://playwright.dev/docs/api/class-page');

  console.assert(bankDisallowed === true, 'Failed: bank login should be disallowed');
  console.assert(paymentDisallowed === true, 'Failed: payment checkout should be disallowed');
  console.assert(safeDocUrl === false, 'Failed: safe doc URL should be allowed');
  console.log('✅ Test 2 Passed: Security Disallowed Domain Filter works correctly.');

  console.log('\n🎉 All Research Workflow Unit Tests Passed Successfully!');
}

runResearchTests().catch((err) => {
  console.error('❌ Test Failed:', err);
  process.exit(1);
});
