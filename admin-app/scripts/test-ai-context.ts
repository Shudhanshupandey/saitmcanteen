
async function test() {
    try {
        const response = await fetch('http://localhost:3000/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                message: "I want 1 Samosa",
                context: {
                    studentDetails: {
                        name: "Test User",
                        mobile: "9876543210",
                        rollNumber: "12345"
                    },
                    menu: [
                        { id: "1", name: "Samosa", price: 15, available: true, prepTime: 5, category: "Snacks", description: "Yummy" }
                    ],
                    currentOrder: [],
                    messages: []
                }
            })
        });

        if (!response.ok) {
            console.error('Response status:', response.status);
            const text = await response.text();
            console.error('Response body:', text);
            return;
        }

        const data = await response.json();
        console.log('AI Response:', data.data.message);

        // Check if response asks for details
        const message = data.data.message.toLowerCase();
        if (message.includes('name') && message.includes('phone') && message.includes('roll')) {
            console.log('FAIL: AI is still asking for details.');
        } else {
            console.log('PASS: AI did not ask for details (or asked for confirmation).');
        }

    } catch (error) {
        console.error("Error:", error);
    }
}

test();
