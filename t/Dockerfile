# DOCKER_NAME=ngcp-web-tests-e2e-trixie
FROM docker.mgm.sipwise.com/sipwise-trixie:latest

# Important! Update this no-op ENV variable when this Dockerfile
# is updated with the current date. It will force refresh of all
# of the base images and things like `apt-get update` won't be using
# old cached versions when the Dockerfile is built.
ENV REFRESHED_AT=2026-12-07
ENV NODE_PATH=/usr/lib/nodejs:/usr/share/nodejs

# Prepare .bash_history for test runs
RUN echo "./run_web_e2e" > /root/.bash_history

# Files that get-code generates
COPY t/sources.list.d/builddeps.list /etc/apt/sources.list.d/
COPY t/sources.list.d/preferences /etc/apt/preferences.d/

# Set up base system and dependencies, install Node 26
RUN apt-get update && \
    apt-get install --assume-yes --no-install-recommends \
        bzip2 \
        iproute2 \
        libdbus-glib-1-2 libgtk2.0-0 libgtk-3-0 libnotify-dev libgbm-dev libnss3 libxss1 libasound2 libxtst6 \
        nodejs \
        unzip \
        wget \
        xauth \
        xvfb \
        xz-utils && \
    apt-get clean

# Installing Chrome (136.0.7103.59)
RUN wget https://deb.sipwise.com/files/google-chrome-stable_136_amd64.deb && \
    apt install -y ./google-chrome-stable_136_amd64.deb  && \
    rm -f google-chrome-stable_136_amd64.deb

# Installing Firefox (lang=en_US) (138.0.1)
RUN wget https://deb.sipwise.com/files/firefox-138.0.1.tar.xz && \
    tar xvf firefox-138.0.1.tar.xz && \
    ln -s /home/selenium/firefox/firefox /usr/bin/firefox && \
    rm -f firefox-138.0.1.tar.xz

WORKDIR /code

# Install yarn (1.22.22) as a real executable, so it also works in
# non-interactive scripts like run_web_e2e (aliases don't).
COPY .yarn/releases/ /code/.yarn/releases/
RUN printf '#!/bin/sh\nexec node /code/.yarn/releases/yarn-1.22.22.js "$@"\n' > /usr/local/bin/yarn && \
    chmod +x /usr/local/bin/yarn
RUN node --version && yarn --version

# Install Cypress (14.3.3) and dependencies, check if its installed properly
ADD package.json /code/
ADD yarn.lock /code/
ADD .yarnrc /code/
RUN yarn install && \
    yarn cypress install -f && \
    yarn cypress verify && \
    yarn cypress --version

################################################################################
# Instructions for usage
# ------------------------------------------------------------------------------  
# to run the tests, you need to follow 3 STEPS:
#
# Go to 1a if you want to build the base image from scratch or
# Go to 1b if you want to use the existing docker image.
#
# 1a. Build the base image from scratch
# You need to put in the proper NGCP sources at t/sources.list.d/
# % docker build --tag="ngcp-web-tests-e2e-trixie" -f ./t/Dockerfile .
#
# 1b. Use the existing docker image, tagged with the branch you are on:
# 'latest' on master, the release branch name (e.g. 'mr13.5.1') on release branches. Without a tag, Docker pulls 'latest', which is the master image.
# % docker pull docker.mgm.sipwise.com/ngcp-web-tests-e2e-trixie:mr13.5.1
#
# 2. Run the container:
# 'latest' on master, the release branch name (e.g. 'mr13.5.1') on release branches.
#
# CSC - run the following command from root folder of git repository to run a new container:
# % docker run --rm -i -t -v "/${PWD}/cypress:/code/cypress:rw" -v "/${PWD}/package.json:/code/package.json:ro" -v "/${PWD}/cypress.ci.csc.template.js:/code/cypress.template.js:ro" -v "/${PWD}/t/run_web_e2e:/code/run_web_e2e:ro" docker.mgm.sipwise.com/ngcp-web-tests-e2e-trixie:mr13.5.1 bash
#
# AUI - run the following command from root folder of git repository to run a new container:
# % docker run --rm -i -t -v "/${PWD}/cypress:/code/cypress:rw" -v "/${PWD}/package.json:/code/package.json:ro" -v "/${PWD}/cypress.ci.aui.template.js:/code/cypress.template.js:ro" -v "/${PWD}/t/run_web_e2e:/code/run_web_e2e:ro" docker.mgm.sipwise.com/ngcp-web-tests-e2e-trixie:mr13.5.1 bash
#
# NOTE: When you are working on Mac, add the --platform linux/amd64 flag  after "docker run" and it will create an amd64 image instead of an arm64 image.
#
# 3. Once you are inside the docker run:
#   ./run_web_e2e <parameters>
# The parameters are:
#    application_to_test="$1" ( mandatory: aui || csc)
#    ui_address="$2" (mandatory)
#    api_address="$3" (mandatory, eg. https://{ip}:1443)
#    group="$4" (optional: if no group is added all tests will be executed)
################################################################################
