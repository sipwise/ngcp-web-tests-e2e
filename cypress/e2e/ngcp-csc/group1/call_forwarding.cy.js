/// <reference types="cypress" />

import {
    apiLoginAsSuperuser,
    apiCreateCustomer,
    apiCreateDomain,
    apiCreateSubscriber,
    apiRemoveDomainBy,
    apiRemoveCustomerBy,
    apiRemoveSubscriberBy,
    getRandomNum
} from '../../../support/e2e'

const ngcpConfig = Cypress.config('ngcpConfig')

const domain = {
    domain: 'domainCallForwarding',
    reseller_id: 1
}

const subscriber = {
    username: 'subscriberCF',
    webusername: 'subscriberCF',
    email: 'subscriberCF@test.com',
    external_id: 'subscriberCF',
    password: 'sub' + getRandomNum() + 'pass',
    webpassword: 'sub' + getRandomNum() + 'pass',
    domain: domain.domain,
    customer_id: 0,
    subscriber_id: 0,
    primary_number: {
        sn: 13,
        ac: 13,
        cc: 1113
    },
}

const customer = {
    billing_profile_definition: 'id',
    billing_profile_id: 1,
    external_id: 'customerCF',
    contact_id: 1,
    status: 'active',
    type: 'sipaccount'
}

const subscriberLoginInfo = {
    username: `${subscriber.webusername}@${subscriber.domain}`,
    password: `${subscriber.webpassword}`
}

context('Call Forwarding tests', () => {
    before(() => {
        Cypress.log({ displayName: 'API URL', message: ngcpConfig.apiHost })
        apiLoginAsSuperuser().then(authHeader => {
            Cypress.log({ displayName: 'INIT', message: 'Preparing environment...'})
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
            apiRemoveDomainBy({ domain: domain.domain, authHeader })
            cy.log('Finished data cleanup')
            apiCreateDomain({ data: domain, authHeader })
            apiCreateCustomer({ data: customer, authHeader }).then(({ id }) => {
                subscriber.customer_id = id
            })
            cy.log('Finished data creation, start running tests...')
        })
    })

    after(() => {
        Cypress.log({ displayName: 'END', message: 'Starting cleanup...' })
        apiLoginAsSuperuser().then(authHeader => {
            apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
            apiRemoveCustomerBy({ external_id: customer.external_id, authHeader })
            apiRemoveDomainBy({ domain: domain.domain, authHeader })
            cy.log('Cleanup complete!')
        })
    })

    context('Call Forward page tests', () => {
        beforeEach(() => {
            apiLoginAsSuperuser().then(authHeader => {
                apiRemoveSubscriberBy({ username: subscriber.username, authHeader })
                apiCreateSubscriber({ data: subscriber, authHeader })
            })
        })

        it('Add and delete available, not available and busy Call Forwarding', () => {
            cy.quickLoginCSC(subscriberLoginInfo.username, subscriberLoginInfo.password)
            cy.get('a[href="#/user/dashboard"]').should('be.visible')

            cy.get('div[data-cy="q-item-label"]').contains('Call Settings').click()
            cy.get('a[href="#/user/call-forwarding"]').click()

            cy.get('button[data-cy="csc-add-forwarding"]').click()
            cy.get('div[data-cy="csc-add-forwarding-available"]').click()
            cy.get('div[id="csc-wrapper-call-forwarding"]').contains('condition').should('be.visible')

            cy.get('div[id="csc-wrapper-call-forwarding"] span').contains('Always').should('be.visible')
            cy.get('button[data-cy="csc-add-forwarding"]').click()
            cy.get('div[data-cy="csc-add-forwarding-not-available"]').click()

            cy.get('div[id="csc-wrapper-call-forwarding"]').contains('If not available').should('be.visible')
            cy.get('button[data-cy="csc-add-forwarding"]').click()
            cy.get('div[data-cy="csc-add-forwarding-busy"]').click()

            cy.get('div[id="csc-wrapper-call-forwarding"]').contains('If busy').should('be.visible')
            cy.get('i[data-cy="q-icon"]').contains('more_vert').first().click()
            cy.get('div[data-cy="csc-forwarding-delete"]').click()
            cy.get('span[class="block"]').contains('OK').click()

            cy.get('div[id="csc-wrapper-call-forwarding"] span').contains('Always').should('not.exist')
            cy.get('i[data-cy="q-icon"]').contains('more_vert').first().click()
            cy.get('div[data-cy="csc-forwarding-delete"]').click()
            cy.get('span[class="block"]').contains('OK').click()

            cy.get('div[id="csc-wrapper-call-forwarding"]').contains('If not available').should('not.exist')
            cy.get('i[data-cy="q-icon"]').contains('more_vert').first().click()
            cy.get('div[data-cy="csc-forwarding-delete"]').click()
            cy.get('span[class="block"]').contains('OK').click()

            cy.get('div[id="csc-wrapper-call-forwarding"]').contains('If busy').should('not.exist')
        })

        it('Add two numbers to forward to', () => {
            cy.quickLoginCSC(subscriberLoginInfo.username, subscriberLoginInfo.password)
            cy.get('a[href="#/user/dashboard"]').should('be.visible')

            cy.get('div[data-cy="q-item-label"]').contains('Call Settings').click()
            cy.get('a[href="#/user/call-forwarding"]').click()

            cy.get('button[data-cy="csc-add-forwarding"]').click()
            cy.get('div[data-cy="csc-add-forwarding-available"]').click()
            cy.get('div[id="csc-wrapper-call-forwarding"]').contains('condition').should('be.visible')

            cy.get('div[id="csc-wrapper-call-forwarding"] span').contains('Always').should('be.visible')
            cy.get('span[data-cy="csc-cf-destination"]').click()
            cy.get('input').type('0123456789')
            cy.get('button').contains('Set').click()

            cy.get('div[data-cy="q-item-label"]').contains('Forwarded to').should('be.visible')
            cy.get('span[value="0123456789"]').should('be.visible')
            cy.get('i[data-cy="q-icon"]').contains('more_vert').first().click()
            cy.get('div[data-cy="csc-forwarding-to-number"]').click()

            cy.get('i').contains('access_time').click()
            cy.get('input').clear()
            cy.get('input').type('30')
            cy.get('button').contains('Set').click()

            cy.get('div[class="q-item__label"]').contains('30 seconds').should('be.visible')
            cy.get('span[data-cy="csc-cf-destination"]').last().click()
            cy.get('input').type('9876543210')
            cy.get('button').contains('Set').click()

            cy.get('span[value="9876543210"]').should('be.visible')
        })

        it('Add "Forward to voicebox" and delete it', () => {
            cy.quickLoginCSC(subscriberLoginInfo.username, subscriberLoginInfo.password)
            cy.get('a[href="#/user/dashboard"]').should('be.visible')

            cy.get('div[data-cy="q-item-label"]').contains('Call Settings').click()
            cy.get('a[href="#/user/call-forwarding"]').click()

            cy.get('button[data-cy="csc-add-forwarding"]').click()
            cy.get('div[data-cy="csc-add-forwarding-available"]').click()
            cy.get('div[id="csc-wrapper-call-forwarding"]').contains('condition').should('be.visible')

            cy.get('div[id="csc-wrapper-call-forwarding"] span').contains('Always').should('be.visible')
            cy.get('i[data-cy="q-icon"]').contains('more_vert').first().click()
            cy.get('div[data-cy="csc-forwarding-to-voicebox"]').click()

            cy.get('i').contains('access_time').click()
            cy.get('input:visible').clear()
            cy.get('input:visible').type('30')
            cy.get('button').contains('Set').click()

            cy.get('div[class="q-item__label"]').contains('30 seconds').should('be.visible')
            cy.get('i[data-cy="q-icon"]').contains('more_vert').last().click()
            cy.get('div[data-cy="csc-forwarding-delete"]').click()
            cy.get('span[class="block"]').contains('OK').click()

            cy.get('div[class="q-item__label"]').contains('30 seconds').should('not.exist')
        })

        it('Disable and Enable a Call Forward condition', () => {
            cy.quickLoginCSC(subscriberLoginInfo.username, subscriberLoginInfo.password)
            cy.get('a[href="#/user/dashboard"]').should('be.visible')

            cy.get('div[data-cy="q-item-label"]').contains('Call Settings').click()
            cy.get('a[href="#/user/call-forwarding"]').click()

            cy.get('button[data-cy="csc-add-forwarding"]').click()
            cy.get('div[data-cy="csc-add-forwarding-available"]').click()
            cy.get('div[id="csc-wrapper-call-forwarding"]').contains('condition').should('be.visible')

            cy.get('div[id="csc-wrapper-call-forwarding"] span').contains('Always').should('be.visible')
            cy.get('i[data-cy="q-icon"]').contains('more_vert').first().click()
            cy.get('div[data-cy="csc-forwarding-disable"]').click()

            cy.get('div[data-cy="q-item-section"][class*="disabled"]').should('be.visible')
            cy.get('i[data-cy="q-icon"]').contains('more_vert').first().click()
            cy.get('div[data-cy="csc-forwarding-disable"]').click()

            cy.get('div[data-cy="q-item-section"][class*="disabled"]').should('not.exist')
        })

        it('Make global "After ring timeout" box appear and change value', () => {
            cy.quickLoginCSC(subscriberLoginInfo.username, subscriberLoginInfo.password)
            cy.get('a[href="#/user/dashboard"]').should('be.visible')

            cy.get('div[data-cy="q-item-label"]').contains('Call Settings').click()
            cy.get('a[href="#/user/call-forwarding"]').click()

            cy.get('button[data-cy="csc-add-forwarding"]').click()
            cy.get('div[data-cy="csc-add-forwarding-available"]').click()
            cy.get('div[id="csc-wrapper-call-forwarding"]').contains('condition').should('be.visible')
            cy.get('div[id="csc-wrapper-call-forwarding"] span').contains('Always').should('be.visible')
            cy.get('i[data-cy="q-icon"]').contains('more_vert').first().click()
            cy.get('div[data-cy="csc-forwarding-ring-primary"]').click()
            cy.get('div[data-cy="q-item-label"]').contains('After Ring Timeout').should('be.visible')
            cy.get('button[data-cy="csc-add-forwarding"]').click()
            cy.intercept({ method: 'GET', pathname: '**/api/cfdestinationsets/**' }).as('getCFDestinationSet')
            cy.get('div[data-cy="csc-add-forwarding-available"]').click()
            cy.wait('@getCFDestinationSet')
            cy.get('span[data-cy="csc-forwarding-ring-timeout-global-edit"]').should('be.visible')
            cy.get('span[data-cy="csc-forwarding-ring-timeout-global-edit"]').click()
            cy.get('input[data-cy="csc-forwarding-ring-timeout-global-input"]').clear().type('20')
            cy.get('button[data-cy="q-btn"] span').contains("Set").click()
            cy.get('div[class="q-item__label"]').contains('20 seconds').should('be.visible')
            cy.get('div[class="q-item__label"]').contains('60 seconds').should('not.exist')
        })

        it('Make sure that forwards other than primary number dont get changed', () => {
            cy.quickLoginCSC(subscriberLoginInfo.username, subscriberLoginInfo.password)
            cy.get('a[href="#/user/dashboard"]').should('be.visible')

            cy.get('div[data-cy="q-item-label"]').contains('Call Settings').click()
            cy.get('a[href="#/user/call-forwarding"]').click()

            cy.get('button[data-cy="csc-add-forwarding"]').click()
            cy.get('div[data-cy="csc-add-forwarding-available"]').click()
            cy.get('div[id="csc-wrapper-call-forwarding"]').contains('condition').should('be.visible')
            cy.get('div[id="csc-wrapper-call-forwarding"] span').contains('Always').should('be.visible')
            cy.get('i[data-cy="q-icon"]').contains('more_vert').first().click()
            cy.get('div[data-cy="csc-forwarding-ring-primary"]').click()
            cy.get('div[data-cy="q-item-label"]').contains('After Ring Timeout').should('be.visible')
            cy.get('i[data-cy="q-icon"]').contains('more_vert').first().click()
            cy.get('div[data-cy="csc-forwarding-to-voicebox"]').click()
            cy.get('span[data-cy="csc-forwarding-ring-timeout-global-edit"]').should('be.visible')
            cy.get('span[data-cy="csc-forwarding-ring-timeout-global-edit"]').click()
            cy.get('input[data-cy="csc-forwarding-ring-timeout-global-input"]').clear().type('20')
            cy.get('button[data-cy="q-btn"] span').contains("Set").click()
            cy.get('div[class="q-item__label"]').contains('20 seconds').should('be.visible')
            cy.get('div[class="q-item__label"]').contains('60 seconds').should('be.visible')
        })

        it('Hover over call forward time to check if popup appears', () => {
            cy.quickLoginCSC(subscriberLoginInfo.username, subscriberLoginInfo.password)
            cy.get('a[href="#/user/dashboard"]').should('be.visible')

            cy.get('div[data-cy="q-item-label"]').contains('Call Settings').click()
            cy.get('a[href="#/user/call-forwarding"]').click()

            cy.get('button[data-cy="csc-add-forwarding"]').click()
            cy.get('div[data-cy="csc-add-forwarding-available"]').click()
            cy.get('div[id="csc-wrapper-call-forwarding"]').contains('condition').should('be.visible')
            cy.get('div[id="csc-wrapper-call-forwarding"] span').contains('Always').should('be.visible')
            cy.get('i[data-cy="q-icon"]').contains('more_vert').first().click()
            cy.get('div[data-cy="csc-forwarding-ring-primary"]').click()
            cy.get('span[style="white-space: nowrap;"]').contains("60 seconds").trigger('mouseenter').trigger('pointerenter')
            cy.get('div[role="tooltip"]').contains('This setting is synced with "After Ring Timeout", which can be edited above').should('exist')
        })
    })
})
