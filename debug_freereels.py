import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page()
        page.on('console', lambda msg: print(f'CONSOLE [{msg.type}]: {msg.text}'))
        
        # Track failed requests
        page.on("requestfailed", lambda request: print(f"Request failed: {request.url} - {request.failure.error_text}"))
        
        await page.goto('file:///F:/dramarosi/index.html')
        
        # Select Freereels
        await page.select_option('#platform-selector', 'freereels')
        await page.wait_for_timeout(2000)
        
        # Click first drama card
        cards = await page.query_selector_all('.drama-card')
        if cards:
            await cards[0].click()
            await page.wait_for_timeout(2000)
            
            # Click play
            play_btn = await page.query_selector('#btn-play-first')
            if play_btn:
                await play_btn.click()
                print("Clicked play")
                await page.wait_for_timeout(8000)
            else:
                print("Play button not found")
        else:
            print("No drama cards found")
            
        await browser.close()

asyncio.run(main())
