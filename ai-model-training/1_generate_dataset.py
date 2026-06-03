import json
import random

# This script generates a synthetic dataset to train our AI model.
# In a real scenario, you would scrape thousands of real interview questions and answers,
# or use GPT-4/Gemini to generate a massive high-quality dataset.
# Here, we create a few examples to show the exact JSONL format required for fine-tuning.

def generate_training_data():
    dataset = []
    
    # Example 1: Frontend - React (Good Answer)
    dataset.append({
        "instruction": "You are an expert technical interviewer. Evaluate the candidate's answer based on Accuracy, Completeness, and Communication. Provide an overall score out of 10, brief feedback, and an ideal answer.\n\nRole: Frontend Developer\nDifficulty: Medium\nQuestion: Can you explain the difference between useEffect and useLayoutEffect in React?\nCandidate Answer: useEffect runs asynchronously after the render is committed to the screen, so it doesn't block painting. useLayoutEffect runs synchronously immediately after DOM mutations but before the browser paints. You should use useLayoutEffect if you need to read layout from the DOM and synchronously re-render to avoid visual flickering.",
        "output": json.dumps({
            "score": 9.5,
            "accuracy": 10,
            "completeness": 9,
            "communication": 9.5,
            "feedback": "Excellent answer. You correctly identified the synchronous vs asynchronous execution and provided the exact primary use case for useLayoutEffect (preventing visual flicker).",
            "idealAnswer": "useEffect runs asynchronously after the browser paints, making it ideal for data fetching and subscriptions. useLayoutEffect runs synchronously after DOM mutations but before painting, which is necessary when measuring DOM elements to prevent visual flickering before the user sees the update."
        })
    })

    # Example 2: Backend - Node.js (Poor Answer)
    dataset.append({
        "instruction": "You are an expert technical interviewer. Evaluate the candidate's answer based on Accuracy, Completeness, and Communication. Provide an overall score out of 10, brief feedback, and an ideal answer.\n\nRole: Backend Developer\nDifficulty: Easy\nQuestion: What is the Event Loop in Node.js?\nCandidate Answer: The event loop is a loop that runs in Node.js and handles all the events. It makes Node.js fast because it can do multiple things at once.",
        "output": json.dumps({
            "score": 4.0,
            "accuracy": 5,
            "completeness": 3,
            "communication": 4,
            "feedback": "Your answer is too vague. While you mentioned it handles events, you missed the critical concept that Node.js is single-threaded and the event loop offloads operations to the system kernel whenever possible to enable non-blocking I/O.",
            "idealAnswer": "The Event Loop is what allows Node.js to perform non-blocking I/O operations despite being single-threaded. It does this by offloading operations to the system kernel whenever possible. It executes callbacks registered for events in a specific order across multiple phases (timers, pending callbacks, poll, check, close callbacks)."
        })
    })

    # Example 3: DevOps - Docker (Average Answer)
    dataset.append({
        "instruction": "You are an expert technical interviewer. Evaluate the candidate's answer based on Accuracy, Completeness, and Communication. Provide an overall score out of 10, brief feedback, and an ideal answer.\n\nRole: DevOps Engineer\nDifficulty: Medium\nQuestion: What is the difference between a Docker image and a container?\nCandidate Answer: An image is like a template, it has the code and dependencies. A container is the running instance of that image. You can have many containers running from one image.",
        "output": json.dumps({
            "score": 7.5,
            "accuracy": 8,
            "completeness": 7,
            "communication": 7.5,
            "feedback": "Good basic explanation. You correctly identified the template vs instance relationship. However, you could have mentioned that images are read-only and built in layers, while a container adds a read-write layer on top.",
            "idealAnswer": "A Docker image is a read-only, immutable template built in layers that contains the application code, libraries, and dependencies. A container is a runnable instance of an image. When a container is started, a read-write layer is added on top of the image layers, allowing the container to maintain state."
        })
    })

    # Save to JSONL format (JSON Lines), which HuggingFace/Unsloth prefers
    output_file = "ai-model-training/dataset/interview_training_data.jsonl"
    with open(output_file, "w") as f:
        for item in dataset:
            f.write(json.dumps(item) + "\n")
            
    print(f"✅ Generated {len(dataset)} training examples in {output_file}")
    print("In a real scenario, you would expand this to 5,000+ examples.")

if __name__ == "__main__":
    generate_training_data()
