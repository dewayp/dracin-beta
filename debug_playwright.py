import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page()
        page.on('console', lambda msg: print('CONSOLE:', msg.text))
        page.on('pageerror', lambda err: print('ERROR:', err))
        await page.goto('file:///f:/dramarosi/index.html')
        await page.wait_for_timeout(3000)
        await browser.close()

asyncio.run(main())
