**Welcome to your CAREER AI project** 

#  AI-Based Career Guidance System

An AI-driven system that provides personalized career recommendations based on user skills, resume data, and industry job requirements. The system not only suggests suitable roles but also identifies skill gaps and generates a structured learning roadmap.

## Overview

Choosing the right career path can be overwhelming due to the vast amount of information available online. This project aims to simplify that process by using Artificial Intelligence and Natural Language Processing (NLP) to:

- Match user profiles with relevant job roles
- Identify missing skills required for those roles
- Suggest a clear learning roadmap

## Features

-  Resume Upload & Skill Extraction  
- Job Recommendation System (Top-K matching)  
- Skill Gap Analysis  
- Course Recommendation  
- Career Roadmap Generation  
- User-Friendly Web Interface  

## Tech Stack

###  Backend
- Python
- Flask / Django
- Scikit-learn (TF-IDF, Cosine Similarity)
- Pandas, NumPy

### Frontend
- HTML, CSS, JavaScript
- React (if used)
- Tailwind CSS

###  Tools
- Git & GitHub
- VS Code
- Jupyter Notebook

---

##  How It Works

1. User inputs skills or uploads resume  
2. Resume is parsed and cleaned using NLP techniques  
3. Skills are extracted and converted into feature vectors using TF-IDF  
4. Cosine similarity is used to match user profile with job descriptions  
5. System recommends top job roles  
6. Skill gap analysis identifies missing skills  
7. Courses are suggested and a roadmap is generated  
##  Dataset

- LinkedIn Job Postings Dataset (Kaggle)
- Custom processed datasets for testing

##  Evaluation

Since the system is recommendation-based, evaluation is done using:

- Scenario-based testing  
- Relevance of recommended roles  
- Accuracy of skill gap identification  
- Practical usefulness of outputs  

##  Installation

```bash
git clone https://github.com/your-username/AIbased_CareerGuidance.git
cd AIbased_CareerGuidance
pip install -r requirements.txt
python app.py

