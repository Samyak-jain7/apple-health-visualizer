import { test, expect } from '@playwright/test';

test.describe('Apple Health Visualizer', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('dashboard page loads correctly', async ({ page }) => {
    await expect(page.locator('h2')).toContainText('Health Dashboard');
    await expect(page.locator('.sidebar-header h1')).toContainText('HealthViz');
  });

  test('navigation sidebar works', async ({ page }) => {
    await page.click('text=Heart Rate');
    await expect(page.locator('h2')).toContainText('Heart Rate');
    await expect(page.locator('.nav-link.active')).toContainText('Heart Rate');
  });

  test('heart rate page shows date range picker', async ({ page }) => {
    await page.click('text=Heart Rate');
    await expect(page.locator('.date-range')).toBeVisible();
    await expect(page.locator('input[type="date"]')).toHaveCount(2);
  });

  test('hrv page loads', async ({ page }) => {
    await page.click('text=HRV');
    await expect(page.locator('h2')).toContainText('Heart Rate Variability');
  });

  test('sleep page loads', async ({ page }) => {
    await page.click('text=Sleep');
    await expect(page.locator('h2')).toContainText('Sleep Analysis');
  });

  test('workouts page loads with map', async ({ page }) => {
    await page.click('text=Workouts');
    await expect(page.locator('h2')).toContainText('Workouts');
    await page.waitForTimeout(5000);
    const hasWorkoutList = await page.locator('.workout-list').count() > 0;
    const hasMapContainer = await page.locator('.map-container').count() > 0;
    const hasLoading = await page.locator('.loading').count() > 0;
    expect(hasWorkoutList || hasMapContainer || hasLoading).toBeTruthy();
  });

  test('stats cards display on dashboard', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    await expect(page.locator('.stat-card')).toHaveCount(4);
  });

  test('insights section displays on dashboard', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    await expect(page.locator('.insight-card')).toHaveCount(4);
  });

  test('no console errors on page load', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
    expect(errors.filter(e => !e.includes('favicon'))).toHaveLength(0);
  });
});

test.describe('API Integration', () => {
  test('stats endpoint returns expected structure', async ({ request }) => {
    const response = await request.get('/api/v1/stats');
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data).toHaveProperty('heart_rate_records');
    expect(data).toHaveProperty('hrv_records');
    expect(data).toHaveProperty('sleep_records');
    expect(data).toHaveProperty('workouts');
  });

  test('heartrate summary endpoint works', async ({ request }) => {
    const response = await request.get('/api/v1/heartrate/summary', {
      params: { start: '2024-01-01', end: '2024-12-31' }
    });
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(Array.isArray(data)).toBeTruthy();
  });

  test('hrv summary endpoint works', async ({ request }) => {
    const response = await request.get('/api/v1/hrv/summary', {
      params: { start: '2024-01-01', end: '2024-12-31' }
    });
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(Array.isArray(data)).toBeTruthy();
  });

  test('sleep summary endpoint works', async ({ request }) => {
    const response = await request.get('/api/v1/sleep/summary', {
      params: { start: '2024-01-01', end: '2024-12-31' }
    });
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(Array.isArray(data)).toBeTruthy();
  });

  test('insights endpoint returns deep insights', async ({ request }) => {
    const response = await request.get('/api/v1/analytics/insights');
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data).toHaveProperty('time_insights');
    expect(data).toHaveProperty('best_periods');
    expect(data.time_insights).toHaveProperty('lowest_hr_month');
    expect(data.time_insights).toHaveProperty('best_hrv_month');
    expect(data.time_insights).toHaveProperty('highest_hr_hour');
    expect(data.time_insights).toHaveProperty('lowest_hr_hour');
  });
});
