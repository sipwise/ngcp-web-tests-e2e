/// <reference types="cypress" />

import {
    apiLoginAsSuperuser,
    apiCreateCustomer,
    apiCreateDomain,
    apiCreateSubscriber,
    apiRemoveDomainBy,
    apiRemoveCustomerBy,
    apiRemoveSubscriberBy,
    getRandomNum,
    apiRemoveSubscriberPhonebookBy,
    apiCreateSubscriberPhonebook
} from '../../../support/e2e'

let issppro = null
const ngcpConfig = Cypress.config('ngcpConfig')

const domain = {
    domain: 'domainSubscriberPhonebook',
    reseller_id: 1
}

const subscriber = {
    username: 'subscriberPhonebook',
    webusername: 'subscriberPhonebook',
    email: 'subscriberPhonebook@test.com',
    external_id: 'subscriberPhonebook',
    password: 'sub' + getRandomNum() + 'pass',
    webpassword: 'sub' + getRandomNum() + 'pass',
    domain: domain.domain,
    customer_id: 0,
    subscriber_id: 0,
    primary_number: {
        sn: 11,
        ac: 22,
        cc: 10
    },
}

const subscriberSharedPhonebook = {
    username: 'subscriberPhonebookShared',
    webusername: 'subscriberPhonebookShared',
    email: 'subscriberPhonebookShared@test.com',
    external_id: 'subscriberPhonebookShared',
    password: 'sub' + getRandomNum() + 'pass',
    webpassword: 'sub' + getRandomNum() + 'pass',
    domain: domain.domain,
    customer_id: 0,
    subscriber_id: 0,
    primary_number: {
        sn: 11,
        ac: 22,
        cc: 20
    },
}

const customer = {
    billing_profile_definition: 'id',
    billing_profile_id: 1,
    external_id: 'customerSubscriberPhonebook',
    contact_id: 1,
    status: 'active',
    type: 'sipaccount'
}

const loginInfo = {
    username: `${subscriber.webusername}@${subscriber.domain}`,
    password: `${subscriber.webpassword}`
}

const subscriberPhonebookEntry = {
    number: "testnumber",
    subscriber_id: 0,
    name: "cscSubscriberPhonebook",
    shared: false
}

const secondSubscriberPhonebookEntry = {
    number: "secondtestnumber",
    subscriber_id: 0,
    name: "SecondSubscriberPhonebook",
    shared: true
}

context('Subscriber phonebook tests', () => {
    before(() => {
        Cypress.log({ displayName: 'API URL', message: ngcpConfig.apiHost })
        apiLoginAsSuperuser().then(authHeader => {
            cy.request({
                method: 'GET',
                url: `${ngcpConfig.apiHost}/api/platforminfo`,
                ...authHeader
            }).then(({ body }) => {
                if (body.type === 'sppro') {
                    issppro = true
                    Cypress.log({ displayName: 'INIT', message: 'Preparing environment...'})
                    apiRemoveSubscriberPhonebookBy({name: secondSubscriberPhonebookEntry.name, authHeader})
                    apiRemoveSubscriberPhonebookBy({name: subscriberPhonebookEntry.name, authHeader})
                    apiRemoveSubscriberBy({ username: subscriberSharedPhonebook.username, authHeader })
                    apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                    apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                    apiRemoveDomainBy({ domain: domain.domain, authHeader })
                    cy.log('Finished data cleanup')
                    apiCreateDomain({ data: domain, authHeader })
                    apiCreateCustomer({ data: customer, authHeader }).then(({ id }) => {
                            subscriber.customer_id = id
                            subscriberSharedPhonebook.customer_id = id
                    })
                    apiCreateSubscriber({ data: subscriber, authHeader })
                    cy.log('Finished data creation, start running tests...')
                } else {
                    issppro = false
                    cy.log('Not a SPPRO instance, skipping all tests...')
                    return
                }
            })
        })
    })

    after(() => {
        if (issppro) {
            Cypress.log({ displayName: 'END', message: 'Starting cleanup...' })
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberPhonebookBy({name: secondSubscriberPhonebookEntry.name, authHeader})
                apiRemoveSubscriberPhonebookBy({name: subscriberPhonebookEntry.name, authHeader})
                apiRemoveSubscriberBy({ username: subscriberSharedPhonebook.username, authHeader })
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
                apiRemoveDomainBy({ domain: domain.domain, authHeader })
            })
            cy.log('Cleanup complete!')
        } else {
            cy.log('Not a SPPRO instance, skipping cleanup...')
        }

    })

    it('Create subscriber phonebook entry', function () {
        if (!issppro) {
            this.skip()
        }

        // Setup: Create Subscriber, delete Phonebook if exists
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberPhonebookBy({name: subscriberPhonebookEntry.name, authHeader})
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            apiCreateSubscriber({ data: subscriber, authHeader })
        })

        cy.quickLoginCSC(loginInfo.username, loginInfo.password)
        cy.intercept({ method: 'GET', pathname: '**/subscriberphonebookentries/**' }).as('getSubscriberPhonebookPage')
        cy.get('div[data-cy="q-item-label"]').contains('Subscriber Phonebook').click()
        cy.wait('@getSubscriberPhonebookPage')

        cy.get('button[data-cy="csc-phonebook-add"]').click()
        cy.get('input[data-cy="csc-phonebook-add-name"]').type(subscriberPhonebookEntry.name)
        cy.get('input[data-cy="csc-phonebook-add-number"]').type(subscriberPhonebookEntry.number)
        cy.get('button[data-cy="csc-phonebook-add-confirm"]').click()

        cy.get('td[class="text-left"]').contains(subscriberPhonebookEntry.name).should('be.visible')
        cy.get('td[class="text-left"]').contains(subscriberPhonebookEntry.number).should('be.visible')

        // Cleanup
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberPhonebookBy({name: subscriberPhonebookEntry.name, authHeader})
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
        })
    })

    it('Edit subscriber phonebook entry', function () {
        if (!issppro) {
            this.skip()
        }

        // Setup: Create Subscriber and Subscriber Phonebook
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberPhonebookBy({name: subscriberPhonebookEntry.name, authHeader})
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            apiCreateSubscriber({ data: subscriber, authHeader }).then(({ id }) => {
                apiCreateSubscriberPhonebook({data: { ...subscriberPhonebookEntry, subscriber_id: id }, authHeader})
            })
        })

        cy.quickLoginCSC(loginInfo.username, loginInfo.password)
        cy.intercept({ method: 'GET', pathname: '**/subscriberphonebookentries/**' }).as('getSubscriberPhonebookPage')
        cy.get('div[data-cy="q-item-label"]').contains('Subscriber Phonebook').click()
        cy.wait('@getSubscriberPhonebookPage')
        cy.get('i').contains('more_vert').click()
        cy.get('div[data-cy="csc-phonebook-entry-edit"]').click()

        cy.get('input[data-cy="csc-phonebook-details-number"]').clear().type('randomnumber')
        cy.get('button[data-cy="csc-phonebook-details-confirm"]').click()

        cy.get('td[class="text-left"]').contains(subscriberPhonebookEntry.name).should('be.visible')
        cy.get('td[class="text-left"]').contains('randomnumber').should('be.visible')

        // Cleanup
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberPhonebookBy({name: subscriberPhonebookEntry.name, authHeader})
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
        })
    })

    it('Try to call back contact', function () {
        if (!issppro) {
            this.skip()
        }

        // Setup: Create Subscriber and Subscriber Phonebook
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberPhonebookBy({name: subscriberPhonebookEntry.name, authHeader})
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            apiCreateSubscriber({ data: subscriber, authHeader }).then(({ id }) => {
                apiCreateSubscriberPhonebook({data: { ...subscriberPhonebookEntry, subscriber_id: id }, authHeader})
            })
        })

        cy.quickLoginCSC(loginInfo.username, loginInfo.password)
        cy.intercept({ method: 'GET', pathname: '**/subscriberphonebookentries/**' }).as('getSubscriberPhonebookPage')
        cy.get('div[data-cy="q-item-label"]').contains('Subscriber Phonebook').click()
        cy.wait('@getSubscriberPhonebookPage')
        cy.window().then((win) => {
            win.addEventListener('unhandledrejection', (event) => {
                const reason = event.reason || {}
                if (reason.name === 'SecurityError' && String(reason.message).includes('ServiceWorkerRegistration')) {
                    event.preventDefault()
                }
            })
        })

        cy.on('uncaught:exception', (err) => {
            if (err.name === 'SecurityError' && err.message.includes('ServiceWorkerRegistration')) {
                return false
            }
        })
        cy.get('i').contains('more_vert').click()
        cy.get('div[data-cy="csc-phonebook-entry-callback"]').click()
        cy.locationShouldBe('#/user/home?number=testnumber')

        // Cleanup
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberPhonebookBy({name: subscriberPhonebookEntry.name, authHeader})
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
        })
    })

    it('Delete subscriber phonebook entry', function () {
        if (!issppro) {
            this.skip()
        }

        // Setup: Create Subscriber and Subscriber Phonebook
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberPhonebookBy({name: subscriberPhonebookEntry.name, authHeader})
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            apiCreateSubscriber({ data: subscriber, authHeader }).then(({ id }) => {
                apiCreateSubscriberPhonebook({data: { ...subscriberPhonebookEntry, subscriber_id: id }, authHeader})
            })
        })

        cy.quickLoginCSC(loginInfo.username, loginInfo.password)
        cy.intercept({ method: 'GET', pathname: '**/subscriberphonebookentries/**' }).as('getSubscriberPhonebookPage')
        cy.get('div[data-cy="q-item-label"]').contains('Subscriber Phonebook').click()
        cy.wait('@getSubscriberPhonebookPage')
        cy.get('i').contains('more_vert').click()
        cy.get('div[data-cy="csc-phonebook-entry-delete"]').click()
        cy.get('span[class="block"]').contains('OK').click()

        cy.get('div').contains('No data available').should('be.visible')

        // Cleanup
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberPhonebookBy({ name: subscriberPhonebookEntry.name, authHeader })
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
        })
    })
})