pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '10'))
    }

    triggers {
        // Build automatically when GitHub sends a push webhook
        githubPush()
        // Fallback for laptops that GitHub cannot reach: check GitHub every 5 minutes
        pollSCM('H/5 * * * *')
    }

    environment {
        IMAGE_NAME = 'parkease'
        NODE_BIN   = 'C:\\Program Files\\nodejs\\node.exe'
        DOCKER_BIN = 'C:\\Users\\msdee\\AppData\\Local\\Programs\\DockerDesktop\\resources\\bin\\docker.exe'
    }

    stages {
        stage('Checkout') {
            steps {
                echo 'Checking out source code from GitHub...'
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                bat 'node --version'
                bat 'npm --version'
                bat 'npm install'
            }
        }

        stage('Syntax Check') {
            steps {
                bat 'node --check server.js'
            }
        }

        stage('Build Docker Image') {
            steps {
                bat 'docker build -t %IMAGE_NAME%:%BUILD_NUMBER% -t %IMAGE_NAME%:latest .'
            }
        }

        stage('Deploy with Docker Compose') {
            steps {
                bat 'docker compose down'
                bat 'docker compose up --build -d'
                bat 'docker compose ps'
            }
        }
    }

    post {
        success {
            echo "BUILD SUCCESS: ParkEase build #${env.BUILD_NUMBER} deployed. API: http://localhost:5000"
        }
        failure {
            echo "BUILD FAILED: ParkEase build #${env.BUILD_NUMBER}. Check the Console Output above."
        }
        always {
            echo "Build finished with result: ${currentBuild.currentResult}"
        }
    }
}
